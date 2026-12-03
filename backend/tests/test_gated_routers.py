"""Tests verifying dormant analytics and collaboration routers are gated off (404) by default."""
import pytest
from fastapi.testclient import TestClient
from httpx import AsyncClient

from app.core.config import settings
from app.main import app


@pytest.mark.asyncio
async def test_analytics_routes_return_404_by_default(client: AsyncClient):
    assert settings.ENABLE_ANALYTICS_API is False

    res_events = await client.post("/api/analytics/events", json={"event_type": "view"})
    assert res_events.status_code == 404

    res_scene_analytics = await client.get("/api/scenes/nonexistent-id/analytics")
    assert res_scene_analytics.status_code == 404

    res_feedback = await client.post(
        "/api/public/scenes/nonexistent-slug/feedback",
        json={"session_id": "s1", "rating": "useful"},
    )
    assert res_feedback.status_code == 404


def test_collaboration_routes_and_websocket_return_404_by_default():
    assert settings.ENABLE_COLLABORATION_API is False
    sync_client = TestClient(app)

    res_rest = sync_client.get("/api/scenes/test-scene-1/presence")
    assert res_rest.status_code == 404

    with pytest.raises(Exception):
        with sync_client.websocket_connect("/api/ws/scenes/test-scene-1"):
            pass

    with pytest.raises(Exception):
        with sync_client.websocket_connect("/api/v1/ws/scenes/test-scene-1"):
            pass


@pytest.mark.asyncio
async def test_public_scene_view_event_still_writes_when_analytics_router_disabled(client: AsyncClient):
    """Published-scene share-link view logging lives in public.py and stays operational cleanly."""
    assert settings.ENABLE_ANALYTICS_API is False

    reg = await client.post(
        "/api/v1/auth/register",
        json={"email": "pub_event@example.com", "password": "password123", "name": "Pub"},
    )
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}
    assembled = await client.post("/api/scenes/assemble", headers=headers, json={})
    scene_id = assembled.json()["scene"]["id"]
    pub = await client.post(f"/api/scenes/{scene_id}/publish", headers=headers)
    slug = pub.json()["share_slug"]

    ev = await client.post(
        f"/api/public/scenes/{slug}/events",
        json={"event_type": "view", "session_id": "sess-1"},
    )
    assert ev.status_code == 202
