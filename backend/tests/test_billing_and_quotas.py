import hmac
import hashlib
import json
import pytest
from httpx import AsyncClient
from unittest.mock import patch
from app.core.config import settings
from app.services.billing_service import verify_payment_signature, verify_webhook_signature


@pytest.mark.asyncio
async def test_get_billing_plans_public(client: AsyncClient):
    """GET /api/v1/billing/plans returns all plan tiers with INR pricing and feature limits."""
    resp = await client.get("/api/v1/billing/plans")
    assert resp.status_code == 200
    data = resp.json()
    assert "plans" in data
    codes = [p["code"] for p in data["plans"]]
    assert "free" in codes
    assert "solo" in codes
    assert "pro" in codes
    assert "team" in codes
    assert "enterprise" in codes

    solo = next(p for p in data["plans"] if p["code"] == "solo")
    assert solo["price_inr"] == 299
    assert solo["annual_price_inr"] == 2499
    assert solo["currency"] == "INR"
    assert solo["recommended"] is True


@pytest.mark.asyncio
async def test_get_billing_usage(client: AsyncClient):
    """GET /api/v1/billing/usage returns current user subscription and active usage counters."""
    reg = await client.post("/api/v1/auth/register", json={
        "email": "usage_user@example.com",
        "password": "password123",
        "name": "Usage User"
    })
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    resp = await client.get("/api/v1/billing/usage", headers=headers)
    assert resp.status_code == 200
    data = resp.json()
    assert data["plan"]["code"] == "free"
    assert data["subscription"]["status"] == "active"
    assert "usage" in data
    assert data["usage"]["projects"]["limit"] == 2


@pytest.mark.asyncio
async def test_project_quota_enforcement_and_upgrade(client: AsyncClient):
    """Free tier user can create at most 2 projects; 3rd is blocked with 402 until upgraded."""
    reg = await client.post("/api/v1/auth/register", json={
        "email": "quota_user@example.com",
        "password": "password123",
        "name": "Quota User"
    })
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1st project -> 201
    p1 = await client.post("/api/v1/projects", json={"name": "Project 1"}, headers=headers)
    assert p1.status_code == 201

    # 2nd project -> 201
    p2 = await client.post("/api/v1/projects", json={"name": "Project 2"}, headers=headers)
    assert p2.status_code == 201

    # 3rd project -> 402 Payment Required
    p3 = await client.post("/api/v1/projects", json={"name": "Project 3"}, headers=headers)
    assert p3.status_code == 402
    assert "limit of 2 project(s)" in p3.json()["detail"]["message"]

    # Upgrade to Solo plan
    upg = await client.post(
        "/api/v1/billing/verify-payment",
        json={
            "plan_code": "solo",
            "razorpay_order_id": "ord_quota_test",
            "razorpay_payment_id": "pay_quota_test",
            "razorpay_signature": "mock_sig",
            "billing_interval": "month",
        },
        headers=headers
    )
    assert upg.status_code == 200
    assert upg.json()["plan"]["code"] == "solo"

    # Now 3rd project creation succeeds!
    p3_again = await client.post("/api/v1/projects", json={"name": "Project 3"}, headers=headers)
    assert p3_again.status_code == 201


@pytest.mark.asyncio
async def test_signature_verification_hmac():
    """Unit test for Razorpay HMAC-SHA256 signature verification."""
    secret = "rzp_secret_key_mock_987654"
    with patch.object(settings, "RAZORPAY_KEY_SECRET", secret):
        order_id = "order_EKwxwAgIt4iNp8"
        payment_id = "pay_29QQoUBi66xm2f"
        msg = f"{order_id}|{payment_id}".encode("utf-8")
        valid_signature = hmac.new(secret.encode("utf-8"), msg, hashlib.sha256).hexdigest()

        assert verify_payment_signature(order_id, payment_id, valid_signature) is True
        assert verify_payment_signature(order_id, payment_id, "tampered_signature_xyz") is False


@pytest.mark.asyncio
async def test_billing_webhook_subscription_lifecycle(client: AsyncClient):
    """Webhook processes subscription.charged and verifies cryptographic webhook signature."""
    secret = "rzp_webhook_secret_mock_123"
    with patch.object(settings, "RAZORPAY_WEBHOOK_SECRET", secret):
        reg = await client.post("/api/v1/auth/register", json={
            "email": "subscriber@example.com",
            "password": "password123",
            "name": "Sub User"
        })
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        # Initialize a subscription record with razorpay_subscription_id
        await client.post(
            "/api/v1/billing/verify-payment",
            json={
                "plan_code": "pro",
                "razorpay_order_id": "ord_sub_init",
                "razorpay_payment_id": "pay_sub_init",
                "razorpay_signature": "mock_sig",
                "billing_interval": "month",
            },
            headers=headers
        )

        webhook_payload = {
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_hook_123",
                        "amount": 69900,
                        "currency": "INR",
                        "status": "captured",
                        "notes": {
                            "user_id": str(reg.json().get("user", {}).get("id") or 1),
                            "plan_code": "pro"
                        }
                    }
                }
            }
        }
        raw_body = json.dumps(webhook_payload).encode("utf-8")
        sig = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()

        resp = await client.post(
            "/api/v1/billing/webhook",
            content=raw_body,
            headers={"Content-Type": "application/json", "X-Razorpay-Signature": sig}
        )
        assert resp.status_code == 200
        assert resp.json()["status"] == "ok"
