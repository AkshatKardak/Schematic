import json
import logging
import time
from typing import Dict, Set, Any
from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger("schematic.collaboration")


class ConnectionManager:
    """Manages real-time WebSocket rooms and broadcast channels per scene."""

    def __init__(self):
        # scene_id -> set of active WebSockets
        self.active_rooms: Dict[str, Set[WebSocket]] = {}
        # websocket -> collaborator state dict (user_id, name, color, cursor, last_heartbeat)
        self.connection_meta: Dict[WebSocket, Dict[str, Any]] = {}

    async def connect(self, websocket: WebSocket, scene_id: str, user_info: Dict[str, Any]):
        await websocket.accept()
        if scene_id not in self.active_rooms:
            self.active_rooms[scene_id] = set()
        self.active_rooms[scene_id].add(websocket)
        self.connection_meta[websocket] = {
            "scene_id": scene_id,
            "user_id": user_info.get("user_id", "anon"),
            "name": user_info.get("name", "Architect"),
            "color": user_info.get("color", "#4CB8C4"),
            "cursor": {"x": 0.0, "y": 0.0, "z": 0.0},
            "last_heartbeat": time.time(),
        }

        # Broadcast user joined event to room
        await self.broadcast_presence(scene_id)
        logger.info(f"User {user_info.get('name')} joined scene room {scene_id}")

    def disconnect(self, websocket: WebSocket):
        meta = self.connection_meta.pop(websocket, None)
        if meta:
            scene_id = meta.get("scene_id")
            if scene_id and scene_id in self.active_rooms:
                self.active_rooms[scene_id].discard(websocket)
                if not self.active_rooms[scene_id]:
                    del self.active_rooms[scene_id]

    async def broadcast_presence(self, scene_id: str):
        if scene_id not in self.active_rooms:
            return

        collaborators = []
        now = time.time()
        for ws in list(self.active_rooms[scene_id]):
            meta = self.connection_meta.get(ws)
            if meta:
                # Discard stale if no heartbeat for 60s
                if now - meta.get("last_heartbeat", 0) > 60:
                    continue
                collaborators.append({
                    "user_id": meta["user_id"],
                    "name": meta["name"],
                    "color": meta["color"],
                    "cursor": meta["cursor"],
                })

        msg = json.dumps({
            "type": "presence_update",
            "collaborators": collaborators,
            "count": len(collaborators),
        })

        for ws in list(self.active_rooms[scene_id]):
            try:
                await ws.send_text(msg)
            except Exception:
                pass

    async def broadcast_message(self, scene_id: str, sender_ws: WebSocket, message: str):
        if scene_id not in self.active_rooms:
            return

        for ws in list(self.active_rooms[scene_id]):
            if ws != sender_ws:
                try:
                    await ws.send_text(message)
                except Exception:
                    pass

    async def broadcast_bytes(self, scene_id: str, sender_ws: WebSocket, data: bytes):
        if scene_id not in self.active_rooms:
            return

        for ws in list(self.active_rooms[scene_id]):
            if ws != sender_ws:
                try:
                    await ws.send_bytes(data)
                except Exception:
                    pass

    def get_collaborators_for_scene(self, scene_id: str) -> list:
        if scene_id not in self.active_rooms:
            return []
        now = time.time()
        return [
            {
                "user_id": meta["user_id"],
                "name": meta["name"],
                "color": meta["color"],
                "cursor": meta["cursor"],
            }
            for ws, meta in self.connection_meta.items()
            if meta.get("scene_id") == scene_id and (now - meta.get("last_heartbeat", 0) <= 60)
        ]


collab_manager = ConnectionManager()
