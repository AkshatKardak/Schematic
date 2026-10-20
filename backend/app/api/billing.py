import logging
from typing import Optional, Literal
from fastapi import APIRouter, Depends, HTTPException, status, Request, Header
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.deps import get_db, get_current_user
from app.core.config import settings
from app.core.plans import get_all_plans, get_plan_definition
from app.core.limiter import limiter
from app.models.user import User
from app.models.plan import Plan
from app.models.project import Project
from app.models.scene import Scene
from app.services.billing_service import (
    get_or_create_user_subscription,
    get_current_usage_counter,
    verify_payment_signature,
    verify_webhook_signature,
    handle_webhook_event,
    _get_razorpay_client,
)
from app.services.email_service import send_receipt_email

logger = logging.getLogger(__name__)
router = APIRouter()


class CreateOrderRequest(BaseModel):
    plan_code: str
    billing_interval: Literal["month", "year"] = "month"


class VerifyPaymentRequest(BaseModel):
    plan_code: str
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    billing_interval: Literal["month", "year"] = "month"


@router.get("/billing/plans")
async def list_plans():
    """Returns canonical subscription plans, pricing, and limits."""
    return {"plans": get_all_plans()}


@router.get("/billing/usage")
async def get_usage_and_subscription(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Returns the authenticated user's current subscription tier, quota limits, and usage."""
    sub = await get_or_create_user_subscription(db, current_user.id)
    plan_res = await db.execute(select(Plan).where(Plan.id == sub.plan_id))
    plan = plan_res.scalars().first()
    plan_code = plan.code if plan else "free"
    plan_def = get_plan_definition(plan_code)

    # Calculate actual project and scene counts
    proj_res = await db.execute(
        select(func.count(Project.id)).where(Project.owner_id == current_user.id)
    )
    project_count = proj_res.scalar() or 0

    scene_res = await db.execute(
        select(func.count(Scene.id))
        .join(Project, Scene.project_id == Project.id)
        .where(Project.owner_id == current_user.id)
    )
    scene_count = scene_res.scalar() or 0

    counter = await get_current_usage_counter(db, current_user.id)

    return {
        "subscription": {
            "status": sub.status,
            "billing_interval": sub.billing_interval,
            "current_period_start": sub.current_period_start,
            "current_period_end": sub.current_period_end,
            "cancel_at_period_end": sub.cancel_at_period_end,
        },
        "plan": plan_def,
        "usage": {
            "projects": {
                "current": project_count,
                "limit": plan_def["limits"].get("max_projects", 2),
            },
            "scenes": {
                "current": scene_count,
                "limit": plan_def["limits"].get("max_scenes_per_project", 3),
            },
            "ai_generations": {
                "current": counter.ai_generations_count,
                "limit": plan_def["limits"].get("monthly_ai_generations", 10),
            },
            "exports": {
                "current": counter.exports_count,
                "allowed": plan_def["limits"].get("exports_allowed", False),
            },
        },
    }


@router.post("/billing/create-order")
@limiter.limit("20/minute")
async def create_billing_order(
    request: Request,
    body: CreateOrderRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Creates a Razorpay order in INR for subscription upgrade."""
    plan_def = get_plan_definition(body.plan_code)
    if body.plan_code == "free":
        raise HTTPException(status_code=400, detail="Free plan does not require checkout order.")

    amount_inr = plan_def["annual_price_inr"] if body.billing_interval == "year" else plan_def["price_inr"]
    amount_paise = amount_inr * 100

    client = _get_razorpay_client()
    if client:
        try:
            order_data = {
                "amount": amount_paise,
                "currency": "INR",
                "receipt": f"rcpt_u{current_user.id}_{body.plan_code}_{int(request.state.start_time if hasattr(request.state, 'start_time') else 0)}",
                "notes": {
                    "user_id": str(current_user.id),
                    "user_email": current_user.email,
                    "plan_code": body.plan_code,
                    "billing_interval": body.billing_interval,
                },
            }
            order = client.order.create(data=order_data)
            return {
                "order_id": order["id"],
                "amount": amount_paise,
                "currency": "INR",
                "key_id": settings.RAZORPAY_KEY_ID,
                "plan_name": plan_def["name"],
            }
        except Exception as exc:
            logger.error("Razorpay order creation failed: %s", exc)
            raise HTTPException(status_code=502, detail=f"Payment gateway error: {exc}")
    else:
        # Development / mock order fallback
        return {
            "order_id": f"order_mock_{current_user.id}_{body.plan_code}",
            "amount": amount_paise,
            "currency": "INR",
            "key_id": "rzp_test_mock_key",
            "plan_name": plan_def["name"],
            "mock": True,
        }


@router.post("/billing/verify-payment")
@limiter.limit("10/minute")
async def verify_payment(
    request: Request,
    body: VerifyPaymentRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Validates payment signature and upgrades user subscription."""
    plan_def = get_plan_definition(body.plan_code)

    # If secret is set, verify cryptographic HMAC signature
    if settings.RAZORPAY_KEY_SECRET:
        valid = verify_payment_signature(
            razorpay_order_id=body.razorpay_order_id,
            razorpay_payment_id=body.razorpay_payment_id,
            razorpay_signature=body.razorpay_signature,
        )
        if not valid:
            raise HTTPException(status_code=400, detail="Invalid payment signature")
    else:
        # In mock dev mode without keys, allow simulated test confirmations
        logger.info("Dev mode: bypassing signature verification for order %s", body.razorpay_order_id)

    # Find or seed the target plan row
    plan_res = await db.execute(select(Plan).where(Plan.code == body.plan_code))
    target_plan = plan_res.scalars().first()
    if not target_plan:
        target_plan = Plan(
            code=plan_def["code"],
            name=plan_def["name"],
            price_inr=plan_def["price_inr"],
            annual_price_inr=plan_def["annual_price_inr"],
            interval=plan_def["interval"],
            limits_json=plan_def["limits"],
        )
        db.add(target_plan)
        await db.commit()
        await db.refresh(target_plan)

    # Update subscription
    sub = await get_or_create_user_subscription(db, current_user.id)
    sub.plan_id = target_plan.id
    sub.status = "active"
    sub.billing_interval = body.billing_interval
    sub.razorpay_payment_id = body.razorpay_payment_id
    sub.razorpay_order_id = body.razorpay_order_id
    await db.commit()
    await db.refresh(sub)

    # Dispatch receipt email
    amount_inr = plan_def["annual_price_inr"] if body.billing_interval == "year" else plan_def["price_inr"]
    try:
        send_receipt_email(
            to_email=current_user.email,
            customer_name=getattr(current_user, "full_name", "") or current_user.email.split("@")[0],
            invoice_id=f"INV-{body.razorpay_payment_id}",
            amount_inr=float(amount_inr),
            plan_name=plan_def["name"],
        )
    except Exception as exc:
        logger.warning("Receipt email dispatch failed: %s", exc)

    return {
        "status": "success",
        "message": f"Successfully upgraded to {plan_def['name']} plan",
        "plan": plan_def,
    }


@router.post("/billing/webhook")
async def billing_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
    x_razorpay_signature: Optional[str] = Header(None, alias="X-Razorpay-Signature"),
):
    """Processes asynchronous webhook callbacks from Razorpay."""
    body_bytes = await request.body()
    if settings.RAZORPAY_WEBHOOK_SECRET:
        if not x_razorpay_signature or not verify_webhook_signature(body_bytes, x_razorpay_signature):
            logger.warning("Rejected Razorpay webhook with invalid signature")
            raise HTTPException(status_code=400, detail="Invalid webhook signature")

    import json
    try:
        event_data = json.loads(body_bytes.decode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid JSON payload: {exc}")

    success = await handle_webhook_event(db, event_data)
    if not success:
        return {"status": "unhandled_or_failed"}
    return {"status": "ok"}
