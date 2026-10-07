"""
Real-time WebSocket Collaboration & Presence Manager

NOTE ON CONCURRENCY & COLLABORATION ARCHITECTURE:
True concurrent editing of shared 3D graph topologies and scene hierarchies
requires Conflict-free Replicated Data Types (CRDTs such as Yjs or Automerge).
This module implements real-time presence, 3D cursor pointers, and multi-server
message fan-out across backend replicas via Redis Pub/Sub. Real-time document
convergence for offline edits or simultaneous mutation must be mediated via
binary CRDT state vector sync streams.
"""

import json
import logging
import time
import asyncio
import hashlib
from typing import Dict, Set, Any, Optional
from fastapi import WebSocket, WebSocketDisconnect

from app.core.config import settings

logger = logging.getLogger("schematic.collaboration")

# Server-derived architectural color palette
PALETTE = ["#4CB8C4", "#A67C3D", "#6E8B5C", "#C9D6E3", "#D9415D", "#E5A93C", "#5B8C85"]


def derive_user_color(user_id: str) -> str:
    """Deterministically derives a color from the user's ID on the server."""
    h = int(hashlib.md5(str(user_id).encode("utf-8")).hexdigest(), 16)
    return PALETTE[h % len(PALETTE)]


class ConnectionManager:
    """
    Manages WebSocket rooms with Redis Pub/Sub broadcast across replicas.
    Local sockets subscribe per scene_id; outgoing messages publish to Redis
    so all backend instances forward to their local room subscribers.
    """

    def __init__(self, redis_url: Optional[str] = None):
        self.redis_url = redis_url or getattr(settings, "REDIS_URL", "redis://localhost:6379/0")
        # scene_id -> set of active local WebSockets
        self.active_rooms: Dict[str, Set[WebSocket]] = {}
        # websocket -> collaborator state dict (user_id, name, color, cursor, last_heartbeat)
        self.connection_meta: Dict[WebSocket, Dict[str, Any]] = {}
        # scene_id -> asyncio.Task for Redis subscriber loop
        self._subscriber_tasks: Dict[str, asyncio.Task] = {}
        # Redis client instance
        self._redis_client = None
        # Periodic pruning background task
        self._prune_task: Optional[asyncio.Task] = None

    async def get_redis(self):
        """Lazy-initializes async Redis client with graceful offline fallback."""
        if self._redis_client is None:
            try:
                import redis.asyncio as aioredis
                client = aioredis.from_url(
                    self.redis_url,
                    encoding="utf-8",
                    decode_responses=False,
                    socket_connect_timeout=2.0,
                )
                # Quick ping to verify connectivity
                await client.ping()
                self._redis_client = client
                logger.info("Connected to Redis Pub/Sub for multi-server WebSocket fan-out.")
            except Exception as exc:
                logger.warning(
                    "Redis Pub/Sub unavailable (%s). Falling back to in-memory broadcast for this replica.",
                    exc,
                )
                self._redis_client = False
        return self._redis_client if self._redis_client is not False else None

    async def start_periodic_pruner(self):
        """Starts background task to prune sockets that haven't heartbeated in > 60s."""
        if self._prune_task is None or self._prune_task.done():
            self._prune_task = asyncio.create_task(self._periodic_heartbeat_pruner())

    async def _periodic_heartbeat_pruner(self):
        while True:
            try:
                await asyncio.sleep(15)
                now = time.time()
                stale_sockets = []
                for ws, meta in list(self.connection_meta.items()):
                    if now - meta.get("last_heartbeat", 0) > 60:
                        stale_sockets.append((ws, meta.get("scene_id")))

                for ws, scene_id in stale_sockets:
                    logger.info("Pruning stale WebSocket connection for scene %s", scene_id)
                    try:
                        await ws.close(code=1000, reason="Heartbeat timeout (60s)")
                    except Exception:
                        pass
                    self.disconnect(ws)
                    if scene_id:
                        await self.broadcast_presence(scene_id)
            except asyncio.CancelledError:
                break
            except Exception as exc:
                logger.error("Error in periodic heartbeat pruner: %s", exc)

    async def connect(
        self,
        websocket: WebSocket,
        scene_id: str,
        user_id: str,
        user_name: str,
    ):
        """Accepts WebSocket and binds server-derived identity."""
        await websocket.accept()

        if scene_id not in self.active_rooms:
            self.active_rooms[scene_id] = set()

        self.active_rooms[scene_id].add(websocket)

        # Strictly server-derived name and color
        server_color = derive_user_color(user_id)
        self.connection_meta[websocket] = {
            "scene_id": scene_id,
            "user_id": user_id,
            "name": user_name,
            "color": server_color,
            "cursor": {"x": 0.0, "y": 0.0, "z": 0.0},
            "last_heartbeat": time.time(),
        }

        # Start periodic pruner if not running
        await self.start_periodic_pruner()

        # Start Redis room subscriber task if first socket in this replica room
        if scene_id not in self._subscriber_tasks or self._subscriber_tasks[scene_id].done():
            self._subscriber_tasks[scene_id] = asyncio.create_task(self._subscribe_redis_channel(scene_id))

        # Broadcast user joined event to room across replicas
        await self.broadcast_presence(scene_id)
        try:
            from app.core.metrics import WEBSOCKET_CONNECTIONS
            WEBSOCKET_CONNECTIONS.inc()
        except Exception:
            pass
        logger.info("User %s (%s) joined scene room %s", user_name, user_id, scene_id)

    def disconnect(self, websocket: WebSocket):
        meta = self.connection_meta.pop(websocket, None)
        if meta:
            try:
                from app.core.metrics import WEBSOCKET_CONNECTIONS
                WEBSOCKET_CONNECTIONS.dec()
            except Exception:
                pass
            scene_id = meta.get("scene_id")
            if scene_id and scene_id in self.active_rooms:
                self.active_rooms[scene_id].discard(websocket)
                if not self.active_rooms[scene_id]:
                    del self.active_rooms[scene_id]
                    # Cancel Redis subscriber task when no local sockets remain
                    task = self._subscriber_tasks.pop(scene_id, None)
                    if task and not task.done():
                        task.cancel()

    async def _subscribe_redis_channel(self, scene_id: str):
        """Listens on Redis channel and forwards messages to all local sockets."""
        redis = await self.get_redis()
        if not redis:
            return

        channel_name = f"schematic:collab:scene:{scene_id}"
        pubsub = redis.pubsub()
        try:
            await pubsub.subscribe(channel_name)
            async for raw_message in pubsub.listen():
                if raw_message["type"] != "message":
                    continue
                data = raw_message["data"]
                # Forward to all local sockets for this scene room
                if scene_id in self.active_rooms:
                    for ws in list(self.active_rooms[scene_id]):
                        try:
                            if isinstance(data, bytes):
                                try:
                                    # Try sending text if valid utf-8 string, else bytes
                                    text = data.decode("utf-8")
                                    await ws.send_text(text)
                                except UnicodeDecodeError:
                                    await ws.send_bytes(data)
                            else:
                                await ws.send_text(str(data))
                        except Exception:
                            pass
        except asyncio.CancelledError:
            pass
        except Exception as exc:
            logger.warning("Redis Pub/Sub subscriber exception on scene %s: %s", scene_id, exc)
        finally:
            try:
                await pubsub.unsubscribe(channel_name)
                await pubsub.close()
            except Exception:
                pass

    async def broadcast_presence(self, scene_id: str):
        """Computes current room presence and publishes to Redis."""
        collaborators = self.get_collaborators_for_scene(scene_id)
        msg = json.dumps({
            "type": "presence_update",
            "scene_id": scene_id,
            "collaborators": collaborators,
            "count": len(collaborators),
        })

        redis = await self.get_redis()
        if redis:
            try:
                channel = f"schematic:collab:scene:{scene_id}"
                await redis.publish(channel, msg.encode("utf-8"))
                return
            except Exception as exc:
                logger.warning("Redis publish failed (%s); using local broadcast.", exc)

        # Fallback local broadcast
        if scene_id in self.active_rooms:
            for ws in list(self.active_rooms[scene_id]):
                try:
                    await ws.send_text(msg)
                except Exception:
                    pass

    async def broadcast_message(self, scene_id: str, sender_ws: Optional[WebSocket], message: str):
        """Broadcasts text message across all replicas via Redis Pub/Sub."""
        redis = await self.get_redis()
        if redis:
            try:
                channel = f"schematic:collab:scene:{scene_id}"
                await redis.publish(channel, message.encode("utf-8"))
                return
            except Exception as exc:
                logger.warning("Redis publish failed (%s); using local broadcast.", exc)

        # Fallback local broadcast
        if scene_id in self.active_rooms:
            for ws in list(self.active_rooms[scene_id]):
                if ws != sender_ws:
                    try:
                        await ws.send_text(message)
                    except Exception:
                        pass

    async def broadcast_bytes(self, scene_id: str, sender_ws: Optional[WebSocket], data: bytes):
        """Broadcasts binary CRDT update across all replicas via Redis Pub/Sub."""
        redis = await self.get_redis()
        if redis:
            try:
                channel = f"schematic:collab:scene:{scene_id}"
                await redis.publish(channel, data)
                return
            except Exception as exc:
                logger.warning("Redis publish failed (%s); using local broadcast.", exc)

        # Fallback local broadcast
        if scene_id in self.active_rooms:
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
