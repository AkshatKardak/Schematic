import json
import logging
import time
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query, HTTPException, status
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
    name: Optional[str] = Query("Architect"),
    color: Optional[str] = Query("#4CB8C4"),
):
    """Real-time bi-directional sync channel for Yjs CRDT diffs, 3D cursor pointers, and presence."""
    user_id = f"user_{int(time.time() * 1000) % 10000}"
    if token:
        try:
            payload = decode_token(token)
            if payload and "sub" in payload:
                user_id = str(payload["sub"])
        except Exception:
            pass

    user_info = {
        "user_id": user_id,
        "name": name or "Architect",
        "color": color or "#4CB8C4",
    }

    await collab_manager.connect(websocket, scene_id, user_info)

    try:
        while True:
            # Can receive text (JSON presence/cursor/op) or binary (Yjs update stream)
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
                        # Broadcast cursor position to room
                        await collab_manager.broadcast_message(scene_id, websocket, raw_text)

                    elif msg_type == "heartbeat":
                        meta = collab_manager.connection_meta.get(websocket)
                        if meta:
                            meta["last_heartbeat"] = time.time()

                    elif msg_type == "yjs_update" or msg_type == "scene_edit":
                        await collab_manager.broadcast_message(scene_id, websocket, raw_text)

                except Exception:
                    pass

            elif "bytes" in message and message["bytes"]:
                # Direct binary Yjs CRDT synchronization
                await collab_manager.broadcast_bytes(scene_id, websocket, message["bytes"])

    except WebSocketDisconnect:
        collab_manager.disconnect(websocket)
        await collab_manager.broadcast_presence(scene_id)
    except Exception as exc:
        logger.warning(f"Collaboration WebSocket error on scene {scene_id}: {exc}")
        collab_manager.disconnect(websocket)
        await collab_manager.broadcast_presence(scene_id)
