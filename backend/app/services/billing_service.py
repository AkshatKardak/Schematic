import hmac
import hashlib
import logging
from typing import Optional, Dict, Any, Tuple
from datetime import datetime, timezone, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

import razorpay
from app.core.config import settings
from app.core.plans import PLAN_TIERS, get_plan_definition
from app.models.plan import Plan
from app.models.subscription import Subscription
from app.models.usage_counter import UsageCounter
from app.models.project import Project
from app.models.scene import Scene
from app.models.user import User

logger = logging.getLogger(__name__)


def _get_razorpay_client() -> Optional[razorpay.Client]:
    """Initializes Razorpay client if credentials are configured."""
    if settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET:
        return razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
    return None


async def get_or_create_user_subscription(db: AsyncSession, user_id: int) -> Subscription:
    """Retrieves current user subscription or seeds a default Free tier subscription."""
    result = await db.execute(
        select(Subscription)
        .where(Subscription.user_id == user_id, Subscription.status.in_(["active", "authenticated"]))
        .order_by(Subscription.id.desc())
    )
    sub = result.scalars().first()
    if sub:
        return sub

    # Look up Free plan row, creating it if database was freshly created in tests
    plan_res = await db.execute(select(Plan).where(Plan.code == "free"))
    free_plan = plan_res.scalars().first()
    if not free_plan:
        free_def = PLAN_TIERS["free"]
        free_plan = Plan(
            code="free",
            name=free_def["name"],
            price_inr=free_def["price_inr"],
            annual_price_inr=free_def["annual_price_inr"],
            interval=free_def["interval"],
            limits_json=free_def["limits"],
        )
        db.add(free_plan)
        await db.commit()
        await db.refresh(free_plan)

    now = datetime.now(timezone.utc)
    new_sub = Subscription(
        user_id=user_id,
        plan_id=free_plan.id,
        status="active",
        billing_interval="month",
        current_period_start=now,
        current_period_end=now + timedelta(days=3650),  # permanent free baseline
    )
    db.add(new_sub)
    await db.commit()
    await db.refresh(new_sub)
    return new_sub


async def get_current_usage_counter(db: AsyncSession, user_id: int) -> UsageCounter:
    """Gets or initializes the monthly usage counter for the current period."""
    now = datetime.now(timezone.utc)
    # 1st day of current month
    period_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    # 1st day of next month
    if period_start.month == 12:
        period_end = period_start.replace(year=period_start.year + 1, month=1)
    else:
        period_end = period_start.replace(month=period_start.month + 1)

    result = await db.execute(
        select(UsageCounter).where(
            UsageCounter.user_id == user_id,
            UsageCounter.period_start <= now,
            UsageCounter.period_end > now,
        )
    )
    counter = result.scalars().first()
    if not counter:
        counter = UsageCounter(
            user_id=user_id,
            period_start=period_start,
            period_end=period_end,
            ai_generations_count=0,
            exports_count=0,
        )
        db.add(counter)
        await db.commit()
        await db.refresh(counter)
    return counter


async def record_usage(db: AsyncSession, user_id: int, feature: str, amount: int = 1) -> None:
    """Increments a usage counter (e.g. 'ai_generations', 'exports')."""
    counter = await get_current_usage_counter(db, user_id)
    if feature == "ai_generations":
        counter.ai_generations_count += amount
    elif feature == "exports":
        counter.exports_count += amount
    await db.commit()


async def check_quota(
    db: AsyncSession,
    user_id: int,
    feature: str,
    project_id: Optional[int] = None,
) -> Tuple[bool, str, Dict[str, Any]]:
    """Evaluates whether the user's plan permits the requested action.
    Returns (allowed: bool, reason_if_blocked: str, plan_meta: dict).
    """
    subscription = await get_or_create_user_subscription(db, user_id)
    # Load plan limits
    plan_res = await db.execute(select(Plan).where(Plan.id == subscription.plan_id))
    plan = plan_res.scalars().first()
    plan_code = plan.code if plan else "free"
    plan_def = get_plan_definition(plan_code)
    limits = plan_def.get("limits", {})

    # Check project creation limit
    if feature == "projects":
        max_proj = limits.get("max_projects", 2)
        if max_proj != -1:
            proj_count_res = await db.execute(
                select(func.count(Project.id)).where(Project.owner_id == user_id)
            )
            count = proj_count_res.scalar() or 0
            if count >= max_proj:
                return (
                    False,
                    f"You have reached your limit of {max_proj} project(s) on the {plan_def['name']} plan.",
                    {"plan": plan_code, "current": count, "max": max_proj},
                )

    # Check scene creation limit
    elif feature == "scenes":
        max_scenes = limits.get("max_scenes_per_project", 3)
        if max_scenes != -1 and project_id:
            scenes_res = await db.execute(
                select(func.count(Scene.id)).where(Scene.project_id == project_id)
            )
            count = scenes_res.scalar() or 0
            if count >= max_scenes:
                return (
                    False,
                    f"You have reached your limit of {max_scenes} scene(s) per project on the {plan_def['name']} plan.",
                    {"plan": plan_code, "current": count, "max": max_scenes},
                )

    # Check AI generation limit
    elif feature == "ai_generations":
        max_ai = limits.get("monthly_ai_generations", 10)
        if max_ai != -1:
            counter = await get_current_usage_counter(db, user_id)
            if counter.ai_generations_count >= max_ai:
                return (
                    False,
                    f"You have reached your monthly quota of {max_ai} AI generations on the {plan_def['name']} plan.",
                    {"plan": plan_code, "current": counter.ai_generations_count, "max": max_ai},
                )

    # Check exports allowed (PDF / PPTX)
    elif feature == "exports":
        if not limits.get("exports_allowed", False):
            return (
                False,
                f"Exporting diagrams (PDF/PPTX) requires the Solo, Pro, or Team plan.",
                {"plan": plan_code, "feature": feature},
            )

    # Check OG Image generation
    elif feature == "og_image":
        if not limits.get("og_image_generation", False):
            return (
                False,
                f"Custom 1200x630 OpenGraph blueprint preview generation requires the Pro or Team plan.",
                {"plan": plan_code, "feature": feature},
            )

    # Check Narration & Notes
    elif feature == "narration":
        if not limits.get("narration_and_notes", False):
            return (
                False,
                f"Audio narration recording and presenter notes require the Pro or Team plan.",
                {"plan": plan_code, "feature": feature},
            )

    # Check API Access
    elif feature == "api_access":
        if not limits.get("api_access", False):
            return (
                False,
                f"Programmatic API key access requires the Pro or Team plan.",
                {"plan": plan_code, "feature": feature},
            )

    # Check Real-time Collaboration
    elif feature == "collaboration":
        if not limits.get("collaboration", False):
            return (
                False,
                f"Multiplayer real-time collaboration requires the Team or Enterprise plan.",
                {"plan": plan_code, "feature": feature},
            )

    return True, "", {"plan": plan_code, "limits": limits}


def verify_payment_signature(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
) -> bool:
    """Validates the Razorpay checkout payment signature using HMAC-SHA256."""
    secret = settings.RAZORPAY_KEY_SECRET
    if not secret:
        logger.warning("RAZORPAY_KEY_SECRET not configured; cannot verify signature")
        return False

    message = f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8")
    generated_sig = hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(generated_sig, razorpay_signature)


def verify_webhook_signature(payload_body: bytes, received_signature: str) -> bool:
    """Validates Razorpay webhook signature header X-Razorpay-Signature."""
    secret = settings.RAZORPAY_WEBHOOK_SECRET
    if not secret:
        logger.warning("RAZORPAY_WEBHOOK_SECRET not configured; failing webhook verification")
        return False

    generated_sig = hmac.new(secret.encode("utf-8"), payload_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(generated_sig, received_signature)


async def handle_webhook_event(db: AsyncSession, event_data: Dict[str, Any]) -> bool:
    """Processes verified Razorpay webhook events and updates subscription status."""
    event_type = event_data.get("event")
    payload = event_data.get("payload", {})
    logger.info("Processing Razorpay webhook event: %s", event_type)

    if event_type in ["subscription.activated", "subscription.charged", "subscription.cancelled", "subscription.halted"]:
        sub_entity = payload.get("subscription", {}).get("entity", {})
        rzp_sub_id = sub_entity.get("id")
        if not rzp_sub_id:
            logger.warning("Webhook payload missing subscription id")
            return False

        res = await db.execute(
            select(Subscription).where(Subscription.razorpay_subscription_id == rzp_sub_id)
        )
        sub = res.scalars().first()
        if not sub:
            logger.warning("No local subscription found for razorpay_id=%s", rzp_sub_id)
            return False

        if event_type == "subscription.activated":
            sub.status = "active"
        elif event_type == "subscription.charged":
            sub.status = "active"
            payment_entity = payload.get("payment", {}).get("entity", {})
            amount_inr = (payment_entity.get("amount", 0) or 0) / 100.0
            invoice_id = payment_entity.get("invoice_id") or payment_entity.get("id") or "INV-RZP"
            # Dispatch receipt email to user
            user_res = await db.execute(select(User).where(User.id == sub.user_id))
            user = user_res.scalars().first()
            if user and user.email:
                from app.services.email_service import send_receipt_email
                plan_res = await db.execute(select(Plan).where(Plan.id == sub.plan_id))
                plan = plan_res.scalars().first()
                plan_name = plan.name if plan else "Schematic Plan"
                send_receipt_email(
                    to_email=user.email,
                    customer_name=getattr(user, "full_name", "") or user.email.split("@")[0],
                    invoice_id=str(invoice_id),
                    amount_inr=amount_inr,
                    plan_name=plan_name,
                )
        elif event_type == "subscription.cancelled":
            sub.status = "cancelled"
        elif event_type == "subscription.halted":
            sub.status = "past_due"

        await db.commit()
        return True

    elif event_type == "payment.captured":
        # One-time payment or invoice payment
        payment_entity = payload.get("payment", {}).get("entity", {})
        notes = payment_entity.get("notes", {})
        user_id = notes.get("user_id")
        plan_code = notes.get("plan_code")
        if user_id and plan_code:
            try:
                uid = int(user_id)
                plan_res = await db.execute(select(Plan).where(Plan.code == plan_code))
                target_plan = plan_res.scalars().first()
                if target_plan:
                    sub = await get_or_create_user_subscription(db, uid)
                    sub.plan_id = target_plan.id
                    sub.status = "active"
                    sub.razorpay_payment_id = payment_entity.get("id")
                    await db.commit()
                    logger.info("Upgraded user %d to plan %s via payment.captured", uid, plan_code)
                    return True
            except Exception as exc:
                logger.error("Error upgrading user from payment.captured: %s", exc)

    return True
