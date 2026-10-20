"""Tests for authenticated scene export endpoint and IDOR security."""
import pytest
from httpx import AsyncClient
from app.core.limiter import limiter


@pytest.mark.asyncio
async def test_export_scene_unauthenticated_returns_401(client: AsyncClient):
    """Unauthenticated calls to /scenes/{scene_id}/export must return 401."""
    resp = await client.post(
        "/api/v1/scenes/some-random-id/export",
        json={"format": "pdf"}
    )
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_export_scene_cross_user_idor_returns_404(client: AsyncClient):
    """User B cannot export User A's scene; must return 404, never leak."""
    # Register User A
    resp_a = await client.post("/api/v1/auth/register", json={
        "email": "owner_export@example.com",
        "password": "password123",
        "name": "Owner Export"
    })
    token_a = resp_a.json()["access_token"]
    headers_a = {"Authorization": f"Bearer {token_a}"}

    # Register User B (Attacker)
    resp_b = await client.post("/api/v1/auth/register", json={
        "email": "attacker_export@example.com",
        "password": "password123",
        "name": "Attacker Export"
    })
    token_b = resp_b.json()["access_token"]
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # User A creates a project and scene
    proj = await client.post(
        "/api/v1/projects",
        json={"name": "Proprietary Architecture"},
        headers=headers_a
    )
    proj_id = proj.json()["id"]

    scene = await client.post(
        f"/api/v1/projects/{proj_id}/scenes",
        json={
            "template_type": "microservices_mesh",
            "config_json": {
                "title": "Confidential Cloud Infrastructure",
                "nodes": [{"id": "auth", "label": "Auth"}],
                "stages": [{"id": "s1", "title": "Stage 1"}]
            }
        },
        headers=headers_a
    )
    scene_id = scene.json()["id"]

    # User B attempts to export User A's scene
    export_resp = await client.post(
        f"/api/v1/scenes/{scene_id}/export",
        json={"format": "pdf"},
        headers=headers_b
    )
    assert export_resp.status_code == 404
    assert export_resp.json()["detail"] == "Scene not found"


@pytest.mark.asyncio
async def test_export_scene_missing_returns_404(client: AsyncClient):
    """Missing scene ID returns 404, never synthesizes fake data."""
    resp = await client.post("/api/v1/auth/register", json={
        "email": "legit_user@example.com",
        "password": "password123",
        "name": "Legit User"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    export_resp = await client.post(
        "/api/v1/scenes/non-existent-uuid-12345/export",
        json={"format": "pdf"},
        headers=headers
    )
    assert export_resp.status_code == 404
    assert export_resp.json()["detail"] == "Scene not found"


@pytest.mark.asyncio
async def test_export_scene_happy_path_pdf(client: AsyncClient):
    """Owner exporting valid scene as PDF returns 200 with application/pdf."""
    resp = await client.post("/api/v1/auth/register", json={
        "email": "pdf_owner@example.com",
        "password": "password123",
        "name": "PDF Owner"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post(
        "/api/v1/projects",
        json={"name": "System Arch"},
        headers=headers
    )
    proj_id = proj.json()["id"]

    scene = await client.post(
        f"/api/v1/projects/{proj_id}/scenes",
        json={
            "template_type": "event_driven_pipeline",
            "config_json": {
                "title": "Payment Pipeline",
                "nodes": [{"id": "n1", "label": "Stripe Ingress"}],
                "stages": [{"id": "s1", "title": "Authorize"}]
            }
        },
        headers=headers
    )
    scene_id = scene.json()["id"]

    # Free tier user attempting export gets 402 Payment Required
    unpaid_resp = await client.post(
        f"/api/v1/scenes/{scene_id}/export",
        json={"format": "pdf", "include_qr": True},
        headers=headers,
    )
    assert unpaid_resp.status_code == 402
    assert "requires the Solo, Pro, or Team plan" in unpaid_resp.json()["detail"]["message"]
    assert unpaid_resp.json()["detail"]["upgrade_required"] is True

    # Upgrade to Solo plan
    await client.post(
        "/api/v1/billing/verify-payment",
        json={
            "plan_code": "solo",
            "razorpay_order_id": "ord_test_pdf",
            "razorpay_payment_id": "pay_test_pdf",
            "razorpay_signature": "sig_mock",
            "billing_interval": "month",
        },
        headers=headers,
    )

    export_resp = await client.post(
        f"/api/v1/scenes/{scene_id}/export",
        json={"format": "pdf", "include_qr": True},
        headers=headers,
    )
    assert export_resp.status_code == 200
    assert export_resp.headers["content-type"] == "application/pdf"
    assert f'filename="schematic_{scene_id}.pdf"' in export_resp.headers["content-disposition"]
    assert len(export_resp.content) > 0


@pytest.mark.asyncio
async def test_export_scene_happy_path_pptx(client: AsyncClient):
    """Owner exporting valid scene as PPTX returns 200 with presentation mime-type."""
    resp = await client.post("/api/v1/auth/register", json={
        "email": "pptx_owner@example.com",
        "password": "password123",
        "name": "PPTX Owner"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Upgrade to Solo plan
    await client.post(
        "/api/v1/billing/verify-payment",
        json={
            "plan_code": "solo",
            "razorpay_order_id": "ord_test_pptx",
            "razorpay_payment_id": "pay_test_pptx",
            "razorpay_signature": "sig_mock",
            "billing_interval": "month",
        },
        headers=headers,
    )

    proj = await client.post(
        "/api/v1/projects",
        json={"name": "PowerPoint Arch"},
        headers=headers,
    )
    proj_id = proj.json()["id"]

    scene = await client.post(
        f"/api/v1/projects/{proj_id}/scenes",
        json={
            "template_type": "event_driven_pipeline",
            "config_json": {
                "title": "Cloud Mesh Deck",
                "nodes": [{"id": "n1", "label": "Worker"}],
                "stages": [{"id": "s1", "title": "Process"}]
            }
        },
        headers=headers
    )
    scene_id = scene.json()["id"]

    export_resp = await client.post(
        f"/api/v1/scenes/{scene_id}/export",
        json={"format": "pptx", "include_qr": False},
        headers=headers
    )
    assert export_resp.status_code == 200
    assert "application/vnd.openxmlformats-officedocument.presentationml.presentation" in export_resp.headers["content-type"]
    assert f'filename="schematic_{scene_id}.pptx"' in export_resp.headers["content-disposition"]
    assert len(export_resp.content) > 0
