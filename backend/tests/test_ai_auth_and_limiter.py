"""Tests for AI endpoint authentication requirements and per-user rate limiting (Fix 4)."""
import pytest
from unittest.mock import patch, AsyncMock
from httpx import AsyncClient

from app.core.limiter import limiter
from app.services.ai_scene_generation import GeneratedSceneConfig, GeneratedNode, GeneratedStage


@pytest.mark.asyncio
async def test_ai_endpoints_reject_unauthenticated(client: AsyncClient):
    # 1. /analyze-topology
    resp1 = await client.post("/api/v1/ai/analyze-topology", json={"stages": []})
    assert resp1.status_code == 401

    # 2. /query-copilot
    resp2 = await client.post("/api/v1/ai/query-copilot", json={"query": "find spof", "stages": []})
    assert resp2.status_code == 401

    # 3. /generate-scene
    resp3 = await client.post("/api/v1/ai/generate-scene", json={"prompt": "create a payment pipeline"})
    assert resp3.status_code == 401


@pytest.mark.asyncio
async def test_ai_endpoints_accept_authenticated_user(client: AsyncClient):
    # Register user
    reg = await client.post("/api/v1/auth/register", json={
        "email": "ai_auth_user@example.com",
        "password": "password123",
        "name": "AI Auth User",
    })
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # /analyze-topology succeeds
    resp1 = await client.post(
        "/api/v1/ai/analyze-topology",
        headers=headers,
        json={"stages": [{"id": "s1", "title": "API Gateway", "type": "gateway"}]},
    )
    assert resp1.status_code == 200
    assert "overall_health_score" in resp1.json()

    # /query-copilot succeeds
    resp2 = await client.post(
        "/api/v1/ai/query-copilot",
        headers=headers,
        json={"query": "Any single point of failure?", "stages": [{"id": "s1", "title": "API Gateway"}]},
    )
    assert resp2.status_code == 200
    assert "answer" in resp2.json()

    # /generate-scene succeeds with valid prompt
    mock_config = GeneratedSceneConfig(
        title="Auth Architecture",
        description="Generated Auth Gateway",
        nodes=[GeneratedNode(id="n1", label="Auth Gateway", type="gateway")],
        edges=[],
        stages=[GeneratedStage(id="st1", title="Ingress", description="Ingress stage", order=1, focus_node_ids=["n1"])],
    )
    with patch("app.api.ai.generate_scene_from_prompt_gemini", new=AsyncMock(return_value=mock_config)):
        resp3 = await client.post(
            "/api/v1/ai/generate-scene",
            headers=headers,
            json={"prompt": "Design an auth gateway"},
        )
        assert resp3.status_code == 200
        assert resp3.json()["scene_config"]["title"] == "Auth Architecture"


@pytest.mark.asyncio
async def test_generate_scene_per_user_rate_limit(client: AsyncClient):
    # Enable limiter for this test
    limiter.enabled = True
    # Reset limiter in-memory storage to ensure clean state
    limiter.reset()

    try:
        # Register User 1
        reg1 = await client.post("/api/v1/auth/register", json={
            "email": "user_quota_1@example.com",
            "password": "password123",
            "name": "Quota User 1",
        })
        assert reg1.status_code == 201
        token1 = reg1.json()["access_token"]
        headers1 = {"Authorization": f"Bearer {token1}"}

        # Register User 2
        reg2 = await client.post("/api/v1/auth/register", json={
            "email": "user_quota_2@example.com",
            "password": "password123",
            "name": "Quota User 2",
        })
        assert reg2.status_code == 201
        token2 = reg2.json()["access_token"]
        headers2 = {"Authorization": f"Bearer {token2}"}

        mock_config = GeneratedSceneConfig(
            title="Generated Topology",
            description="Generated Topology Description",
            nodes=[GeneratedNode(id="n1", label="Node", type="service")],
            edges=[],
            stages=[],
        )

        with patch("app.api.ai.generate_scene_from_prompt_gemini", new=AsyncMock(return_value=mock_config)):
            # User 1 makes 5 allowed requests
            for i in range(5):
                r = await client.post(
                    "/api/v1/ai/generate-scene",
                    headers=headers1,
                    json={"prompt": f"Request {i} from user 1"},
                )
                assert r.status_code == 200, f"Request {i} failed with {r.status_code}: {r.text}"

            # User 1's 6th request must exceed the 5/minute quota and return 429
            r_over = await client.post(
                "/api/v1/ai/generate-scene",
                headers=headers1,
                json={"prompt": "6th request should fail with 429"},
            )
            assert r_over.status_code == 429

            # Proves quota is per-user (not per-IP):
            # User 2 makes a request from the exact same client/IP, and succeeds!
            r_user2 = await client.post(
                "/api/v1/ai/generate-scene",
                headers=headers2,
                json={"prompt": "Request from user 2 should succeed"},
            )
            assert r_user2.status_code == 200

    finally:
        limiter.enabled = False
        limiter.reset()
