import json
import logging
import time
import asyncio
from typing import Optional, List, Dict
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, status
from pydantic import BaseModel

from app.websocket_server import collab_manager
from app.core.security import decode_token

logger = logging.getLogger(__name__)
router = APIRouter()


class CollaboratorInfo(BaseModel):
    user_id: str
    name: str
    color: str
    cursor: Optional[Dict[str, float]] = None


class SceneCollaborationState(BaseModel):
    scene_id: str
    count: int
    collaborators: List[CollaboratorInfo]


@router.get("/scenes/{scene_id}/collaborators", response_model=SceneCollaborationState)
async def get_collaborators(scene_id: str):
    """Retrieve active collaborators for a given 3D scene room."""
    collabs = collab_manager.get_collaborators_for_scene(scene_id)
    return SceneCollaborationState(
        scene_id=scene_id,
        count=len(collabs),
        collaborators=collabs,
    )


@router.post("/scenes/{scene_id}/collaborate")
async def join_collaboration_room(scene_id: str):
    """Signals intention to join real-time collaboration session."""
    return {"status": "ok", "scene_id": scene_id, "websocket_url": f"/api/v1/ws/scenes/{scene_id}"}


@router.websocket("/ws/scenes/{scene_id}")
async def websocket_scene_collaboration(
    websocket: WebSocket,
    scene_id: str,
    token: Optional[str] = Query(None),
):
    """
    Real-time bi-directional sync channel for CRDT diffs, 3D cursor pointers, and presence.
    Enforces JWT authentication: anonymous sockets are strictly rejected.
    Server derives user ID, name, and color from the authenticated token claims.
    """
    # 1. Authenticate WebSocket connection
    auth_token = token
    if not auth_token:
        # Allow client to send auth token as first message within 3.0s window
        await websocket.accept()
        try:
            first_msg = await asyncio.wait_for(websocket.receive(), timeout=3.0)
            if "text" in first_msg and first_msg["text"]:
                parsed = json.loads(first_msg["text"])
                if parsed.get("type") == "auth" and parsed.get("token"):
                    auth_token = parsed["token"]
        except Exception:
            pass

        if not auth_token:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Authentication required")
            return

    try:
        payload = decode_token(auth_token)
        user_id = str(payload.get("sub", "")).strip()
        if not user_id:
            raise ValueError("Token missing sub claim")
    except Exception as exc:
        logger.warning("WebSocket authentication rejected for scene %s: %s", scene_id, exc)
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION, reason="Invalid authentication token")
        return

    # Derive identity server-side; do not trust client-supplied name or color
    user_name = payload.get("name") or payload.get("email") or f"Architect-{user_id[:6]}"

    # Connect to room manager (accepts socket if not already accepted)
    if websocket.client_state.name == "CONNECTED":
        # Already accepted during first message handshake
        if scene_id not in collab_manager.active_rooms:
            collab_manager.active_rooms[scene_id] = set()
        collab_manager.active_rooms[scene_id].add(websocket)
        from app.websocket_server import derive_user_color
        collab_manager.connection_meta[websocket] = {
            "scene_id": scene_id,
            "user_id": user_id,
            "name": user_name,
            "color": derive_user_color(user_id),
            "cursor": {"x": 0.0, "y": 0.0, "z": 0.0},
            "last_heartbeat": time.time(),
        }
        await collab_manager.start_periodic_pruner()
        if scene_id not in collab_manager._subscriber_tasks or collab_manager._subscriber_tasks[scene_id].done():
            collab_manager._subscriber_tasks[scene_id] = asyncio.create_task(collab_manager._subscribe_redis_channel(scene_id))
        await collab_manager.broadcast_presence(scene_id)
    else:
        await collab_manager.connect(websocket, scene_id, user_id=user_id, user_name=user_name)

    try:
        while True:
            message = await websocket.receive()
            if "text" in message and message["text"]:
                raw_text = message["text"]
                try:
                    parsed = json.loads(raw_text)
                    msg_type = parsed.get("type")

                    if msg_type == "cursor_move":
                        meta = collab_manager.connection_meta.get(websocket)
                        if meta:
                            meta["cursor"] = parsed.get("cursor", meta["cursor"])
                            meta["last_heartbeat"] = time.time()
                        # Broadcast cursor position to room via Redis
                        await collab_manager.broadcast_message(scene_id, websocket, raw_text)

                    elif msg_type == "heartbeat":
                        meta = collab_manager.connection_meta.get(websocket)
                        if meta:
                            meta["last_heartbeat"] = time.time()

                    elif msg_type in ("yjs_update", "scene_edit"):
                        meta = collab_manager.connection_meta.get(websocket)
                        if meta:
                            meta["last_heartbeat"] = time.time()
                        await collab_manager.broadcast_message(scene_id, websocket, raw_text)

                except Exception:
                    pass

            elif "bytes" in message and message["bytes"]:
                # Direct binary Yjs CRDT synchronization stream
                meta = collab_manager.connection_meta.get(websocket)
                if meta:
                    meta["last_heartbeat"] = time.time()
                await collab_manager.broadcast_bytes(scene_id, websocket, message["bytes"])

    except WebSocketDisconnect:
        collab_manager.disconnect(websocket)
        await collab_manager.broadcast_presence(scene_id)
    except Exception as exc:
        logger.warning("Collaboration WebSocket error on scene %s: %s", scene_id, exc)
        collab_manager.disconnect(websocket)
        await collab_manager.broadcast_presence(scene_id)
