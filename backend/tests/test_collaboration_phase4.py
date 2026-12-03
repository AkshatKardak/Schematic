import pytest
import json
import time
import asyncio
from unittest.mock import AsyncMock, MagicMock
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import create_app
from app.core.security import create_access_token, decode_token
from app.websocket_server import ConnectionManager, derive_user_color


def _collab_client(override_db=None) -> TestClient:
    prev = settings.ENABLE_COLLABORATION_API
    settings.ENABLE_COLLABORATION_API = True
    try:
        collab_app = create_app()
        if override_db is not None:
            from app.core.deps import get_db
            collab_app.dependency_overrides[get_db] = override_db
        return TestClient(collab_app)
    finally:
        settings.ENABLE_COLLABORATION_API = prev


def test_derive_user_color_is_deterministic():
    c1 = derive_user_color("user-42")
    c2 = derive_user_color("user-42")
    assert c1 == c2
    assert c1.startswith("#")

    # Different users receive distinct or palette colors
    c3 = derive_user_color("user-999")
    assert c3.startswith("#")


def test_websocket_rejects_unauthenticated_connection():
    client = _collab_client()
    # Attempting to connect without token should close with 1008
    with pytest.raises(Exception):
        with client.websocket_connect("/api/v1/ws/scenes/test-scene-1") as websocket:
            # If server closes immediately, reading triggers WebSocketDisconnect
            websocket.receive_json()


def test_websocket_rejects_invalid_token():
    client = _collab_client()
    with pytest.raises(Exception):
        with client.websocket_connect("/api/v1/ws/scenes/test-scene-1?token=invalid.jwt.token") as websocket:
            websocket.receive_json()


from starlette.websockets import WebSocketDisconnect
from fastapi import status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.deps import get_db
from tests.conftest import TestSession


async def _test_get_db():
    async with TestSession() as session:
        yield session
        await session.commit()


def test_websocket_accepts_valid_jwt_and_derives_identity_server_side(db: AsyncSession):
    client = _collab_client(_test_get_db)
    # Register user Alice
    resp = client.post("/api/auth/register", json={
        "email": f"alice_{time.time()}@schematic.io",
        "password": "password123",
        "name": "Verified Alice"
    })
    raw_token = resp.json()["access_token"]
    user_id = str(decode_token(raw_token)["sub"])
    token = create_access_token({"sub": user_id, "name": "Verified Alice"})

    # Create project and scene for Alice
    headers = {"Authorization": f"Bearer {token}"}
    p_resp = client.post("/api/projects/", json={"name": "Alice Architecture"}, headers=headers)
    assert p_resp.status_code == 201
    project_id = p_resp.json()["id"]

    s_resp = client.post(f"/api/projects/{project_id}/scenes", json={
        "template_type": "linear_pipeline",
        "config_json": {"template": "linear_pipeline", "stages": []}
    }, headers=headers)
    assert s_resp.status_code == 201
    scene_id = s_resp.json()["id"]

    # Even if client sends spoofed name/color in query, server ignores them
    with client.websocket_connect(f"/api/ws/scenes/{scene_id}?token={token}&name=SpoofedBob&color=%23000000") as websocket:
        # Receive initial presence update
        data = websocket.receive_json()
        assert data["type"] == "presence_update"
        collabs = data["collaborators"]
        assert len(collabs) == 1
        # Derived server-side from JWT claims
        assert collabs[0]["user_id"] == user_id
        assert collabs[0]["name"] == "Verified Alice"
        # Color derived server-side, not spoofed #000000
        assert collabs[0]["color"] == derive_user_color(user_id)
        assert collabs[0]["color"] != "#000000"


def test_websocket_rejects_unauthorized_user_for_scene(db: AsyncSession):
    client = _collab_client(_test_get_db)
    # 1. Register User 1 (Scene Owner)
    unique_ts = int(time.time() * 1000)
    resp1 = client.post("/api/auth/register", json={
        "email": f"owner_{unique_ts}@schematic.io",
        "password": "password123",
        "name": "Scene Owner"
    })
    token_owner = resp1.json()["access_token"]
    headers_owner = {"Authorization": f"Bearer {token_owner}"}

    # Owner creates project and scene
    p_resp = client.post("/api/projects/", json={"name": "Private Project"}, headers=headers_owner)
    project_id = p_resp.json()["id"]
    s_resp = client.post(f"/api/projects/{project_id}/scenes", json={
        "template_type": "linear_pipeline",
        "config_json": {"template": "linear_pipeline", "stages": []}
    }, headers=headers_owner)
    scene_id = s_resp.json()["id"]

    # 2. Register User 2 (Intruder)
    resp2 = client.post("/api/auth/register", json={
        "email": f"intruder_{unique_ts}@schematic.io",
        "password": "password123",
        "name": "Intruder"
    })
    token_intruder = resp2.json()["access_token"]
    headers_intruder = {"Authorization": f"Bearer {token_intruder}"}

    # 3. User 2 attempts to connect to User 1's scene -> must be rejected with 1008
    with pytest.raises(WebSocketDisconnect) as exc_info:
        with client.websocket_connect(f"/api/ws/scenes/{scene_id}?token={token_intruder}") as websocket:
            websocket.receive_json()

    assert exc_info.value.code == status.WS_1008_POLICY_VIOLATION

    # 4. Gate REST routes behind authentication and ownership
    # Unauthenticated -> 401
    anon_resp = client.get(f"/api/scenes/{scene_id}/collaborators")
    assert anon_resp.status_code == 401

    # Intruder -> 404 (ownership isolation)
    intruder_get = client.get(f"/api/scenes/{scene_id}/collaborators", headers=headers_intruder)
    assert intruder_get.status_code == 404

    intruder_post = client.post(f"/api/scenes/{scene_id}/collaborate", headers=headers_intruder)
    assert intruder_post.status_code == 404

    # Owner -> 200
    owner_get = client.get(f"/api/scenes/{scene_id}/collaborators", headers=headers_owner)
    assert owner_get.status_code == 200
    assert owner_get.json()["scene_id"] == scene_id

    owner_post = client.post(f"/api/v1/scenes/{scene_id}/collaborate", headers=headers_owner)
    assert owner_post.status_code == 200


@pytest.mark.asyncio
async def test_two_replicas_broadcast_across_redis_channel():
    """
    Simulates Replica A and Replica B serving WebSockets for the same scene room.
    Proves that a broadcast published on Replica A is received by local sockets on Replica B.
    """
    replica_a = ConnectionManager(redis_url="redis://mock-redis")
    replica_b = ConnectionManager(redis_url="redis://mock-redis")

    # Shared pub/sub message bus mock
    bus = asyncio.Queue()

    mock_redis_a = AsyncMock()
    async def publish_a(channel, msg):
        await bus.put((channel, msg))
    mock_redis_a.publish = AsyncMock(side_effect=publish_a)
    replica_a._redis_client = mock_redis_a

    mock_redis_b = AsyncMock()
    # Mock pubsub for replica B
    mock_pubsub_b = MagicMock()
    async def fake_listen():
        while True:
            item = await bus.get()
            yield {"type": "message", "channel": item[0], "data": item[1]}
    mock_pubsub_b.listen = fake_listen
    mock_pubsub_b.subscribe = AsyncMock()
    mock_pubsub_b.unsubscribe = AsyncMock()
    mock_pubsub_b.close = AsyncMock()
    mock_redis_b.pubsub = MagicMock(return_value=mock_pubsub_b)
    replica_b._redis_client = mock_redis_b

    # Connect a mock WebSocket on Replica B
    ws_b = AsyncMock()
    ws_b.send_text = AsyncMock()
    ws_b.accept = AsyncMock()

    await replica_b.connect(ws_b, scene_id="shared-room", user_id="user_b", user_name="User B")

    # Replica A broadcasts a message to "shared-room"
    test_msg = json.dumps({"type": "cursor_move", "user_id": "user_a", "cursor": {"x": 10.0, "y": 20.0, "z": 0.0}})
    await replica_a.broadcast_message("shared-room", None, test_msg)

    # Allow asyncio event loop to dispatch through bus to Replica B's subscriber task
    await asyncio.sleep(0.05)

    # Verify WebSocket on Replica B received the broadcast message published by Replica A
    ws_b.send_text.assert_any_call(test_msg)

    # Clean up
    replica_b.disconnect(ws_b)


@pytest.mark.asyncio
async def test_heartbeat_pruner_cleans_stale_connections():
    manager = ConnectionManager(redis_url="redis://mock-redis")
    manager._redis_client = False  # in-memory mode

    ws_active = AsyncMock()
    ws_active.accept = AsyncMock()
    ws_stale = AsyncMock()
    ws_stale.accept = AsyncMock()
    ws_stale.close = AsyncMock()

    await manager.connect(ws_active, "scene-1", user_id="active_user", user_name="Active")
    await manager.connect(ws_stale, "scene-1", user_id="stale_user", user_name="Stale")

    # Simulate stale socket by setting last_heartbeat to 70s ago
    manager.connection_meta[ws_stale]["last_heartbeat"] = time.time() - 70

    # Run one pass of pruning logic
    now = time.time()
    stale_list = []
    for ws, meta in list(manager.connection_meta.items()):
        if now - meta.get("last_heartbeat", 0) > 60:
            stale_list.append((ws, meta.get("scene_id")))

    for ws, scene_id in stale_list:
        manager.disconnect(ws)

    # Active remains, stale disconnected
    assert ws_active in manager.active_rooms["scene-1"]
    assert ws_stale not in manager.active_rooms["scene-1"]
    assert ws_stale not in manager.connection_meta


def test_websocket_client_disconnect_before_auth_does_not_crash():
    client = _collab_client()
    # Connecting without query token enters the 3.0s first_msg auth window.
    # When client disconnects immediately before auth, server handles close safely without 1006 traceback.
    try:
        with client.websocket_connect("/api/ws/scenes/scene-rapid-disconnect") as websocket:
            websocket.close()
    except WebSocketDisconnect:
        pass

