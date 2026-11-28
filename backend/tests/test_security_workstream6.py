"""Security fixes tests: auth token exclusion, limiter proxy key, and public event validation."""
import pytest
import uuid
from httpx import AsyncClient
from starlette.requests import Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.limiter import get_limiter_key
from app.models.scene import Scene
from app.models.project import Project
from app.models.user import User
from app.api.collaboration import _safe_close
from starlette.websockets import WebSocketState
from unittest.mock import AsyncMock


def test_limiter_key_func_trust_proxy_headers():
    """Limiter key_func returns the first X-Forwarded-For hop only when TRUST_PROXY_HEADERS is true."""
    scope = {
        "type": "http",
        "client": ("10.0.0.1", 54321),
        "headers": [(b"x-forwarded-for", b"203.0.113.195, 70.41.3.18")],
    }
    req = Request(scope)

    # When False (default) -> remote IP
    settings.TRUST_PROXY_HEADERS = False
    assert get_limiter_key(req) == "10.0.0.1"

    # When True -> first hop from X-Forwarded-For
    settings.TRUST_PROXY_HEADERS = True
    try:
        assert get_limiter_key(req) == "203.0.113.195"
    finally:
        settings.TRUST_PROXY_HEADERS = False


@pytest.mark.asyncio
async def test_public_event_validation_rejects_unknown_and_negative_stage(client: AsyncClient, db: AsyncSession):
    """/public/scenes/{slug}/events rejects an unknown event_type with 422 and a negative stage_index with 422."""
    # Create test user, project, and published scene
    user = User(
        email=f"sec_test_{uuid.uuid4().hex[:8]}@example.com",
        name="Security Tester",
        password_hash="pw",
    )
    db.add(user)
    await db.flush()

    project = Project(name="Sec Project", owner_id=user.id)
    db.add(project)
    await db.flush()

    slug = f"sec-scene-{uuid.uuid4().hex[:8]}"
    scene = Scene(
        project_id=project.id,
        template_type="linear_pipeline",
        status="published",
        share_slug=slug,
    )
    db.add(scene)
    await db.commit()

    # 1. Unknown event_type -> 422
    res_bad_type = await client.post(
        f"/api/v1/public/scenes/{slug}/events",
        json={"event_type": "arbitrary_injected_event", "stage_index": 0},
    )
    assert res_bad_type.status_code == 422

    # 2. Negative stage_index -> 422
    res_neg_stage = await client.post(
        f"/api/v1/public/scenes/{slug}/events",
        json={"event_type": "view", "stage_index": -1},
    )
    assert res_neg_stage.status_code == 422

    # 3. stage_index > 500 -> 422
    res_large_stage = await client.post(
        f"/api/v1/public/scenes/{slug}/events",
        json={"event_type": "view", "stage_index": 501},
    )
    assert res_large_stage.status_code == 422

    # 4. Valid event -> 202
    res_valid = await client.post(
        f"/api/v1/public/scenes/{slug}/events",
        json={"event_type": "view", "stage_index": 0},
    )
    assert res_valid.status_code == 202


@pytest.mark.asyncio
async def test_safe_close_suppresses_exceptions_on_closed_socket():
    """A socket closed before the auth window does not raise out of the endpoint."""
    mock_ws = AsyncMock()
    mock_ws.client_state = WebSocketState.CONNECTED
    mock_ws.close = AsyncMock(side_effect=RuntimeError("Socket unexpectedly dropped"))

    # Should not raise exception
    await _safe_close(mock_ws, code=1008, reason="Authentication required")
    mock_ws.close.assert_called_once()
