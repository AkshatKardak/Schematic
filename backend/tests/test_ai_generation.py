import pytest
import time
import asyncio
from unittest.mock import patch
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_ai_generation_flow(client: AsyncClient):
    # 1. Register user & create project
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": f"ai_user_{time.time()}@schematic.io", "password": "securepassword123", "name": "AI Test User"},
    )
    assert reg_res.status_code == 201
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj_res = await client.post(
        "/api/v1/projects/",
        headers=headers,
        json={"name": "AI Pipeline Project", "description": "Testing AI schematic generation"},
    )
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    # 2. Create AI generation job from OpenAPI input (synchronously)
    gen_res = await client.post(
        "/api/v1/ai/generations",
        params={"background": "false"},
        headers=headers,
        json={
            "project_id": project_id,
            "input_type": "swagger",
            "input_payload": {"content": "openapi: 3.0.0\ninfo:\n  title: Payment Checkout API"},
            "options": {"visual_style": "modern_dark", "flow_type": "api_request_flow", "run_in_background": False},
        },
    )
    assert gen_res.status_code == 201
    gen_data = gen_res.json()
    gen_id = gen_data["id"]
    assert gen_data["status"] == "completed"
    assert gen_data["result_json"] is not None

    # 3. Get preview
    prev_res = await client.get(f"/api/v1/ai/generations/{gen_id}/preview", headers=headers)
    assert prev_res.status_code == 200
    preview = prev_res.json()
    assert preview["title"] is not None
    assert len(preview["scenes"]) > 0

    # 4. Apply AI result to create a new scene in the project
    apply_res = await client.post(
        f"/api/v1/ai/generations/{gen_id}/apply",
        headers=headers,
        json={"mode": "create_new_scene"},
    )
    assert apply_res.status_code == 200
    applied_scene = apply_res.json()
    assert applied_scene["project_id"] == project_id
    assert len(applied_scene["stages"]) > 0


@pytest.mark.asyncio
async def test_ai_generation_domain_options_persistence(client: AsyncClient):
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": f"domain_test_{time.time()}@schematic.io", "password": "securepassword123", "name": "Domain User"},
    )
    assert reg_res.status_code == 201
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj_res = await client.post(
        "/api/v1/projects/",
        headers=headers,
        json={"name": "Domain Pipeline Project", "description": "Testing domain persistence"},
    )
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    # Synchronous generation for options persistence test
    gen_res = await client.post(
        "/api/v1/ai/generations",
        params={"background": "false"},
        headers=headers,
        json={
            "project_id": project_id,
            "input_type": "swagger",
            "input_payload": {"content": "openapi: 3.0.0\ninfo:\n  title: Domain Test API"},
            "options": {"visual_style": "modern_dark", "flow_type": "api_request_flow", "domain": "business_process", "run_in_background": False},
        },
    )
    assert gen_res.status_code == 201
    gen_data = gen_res.json()
    assert gen_data["options_json"].get("domain") == "business_process"


@pytest.mark.asyncio
async def test_ai_generation_returns_without_awaiting_provider(client: AsyncClient):
    """POST /api/v1/ai/generations returns 202 without awaiting provider completion."""
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": f"async_test_{time.time()}@schematic.io", "password": "securepassword123", "name": "Async User"},
    )
    assert reg_res.status_code == 201
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj_res = await client.post(
        "/api/v1/projects/",
        headers=headers,
        json={"name": "Async Project"},
    )
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    never_set_event = asyncio.Event()

    async def blocking_generate(*args, **kwargs):
        await never_set_event.wait()

    try:
        with patch("app.services.ai.providers.CompositeAIProvider.generate_schematic", side_effect=blocking_generate):
            # Must return immediately with 202 without blocking on never_set_event
            gen_res = await asyncio.wait_for(
                client.post(
                    "/api/v1/ai/generations",
                    headers=headers,
                    json={
                        "project_id": project_id,
                        "input_type": "natural_language",
                        "input_payload": {"content": "Build large distributed architecture"},
                    },
                ),
                timeout=2.0,
            )

        assert gen_res.status_code == 202
        job = gen_res.json()
        assert job["status"] == "pending"
        assert "id" in job
    finally:
        # Release event so background worker cleans up and doesn't hold open db connection
        never_set_event.set()
        await asyncio.sleep(0.05)
