"""Graph Service — First-class CRUD synchronization and extraction for Scene nodes & edges."""
from __future__ import annotations

import uuid
from typing import Any
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.edge import Edge
from app.models.node import Node
from app.models.scene import Scene
from app.models.stage import Stage


def _node_db_id(scene_id: str, raw_key: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"schematic:node:{scene_id}:{raw_key}"))


def _edge_db_id(scene_id: str, from_id: str, to_id: str, protocol: str, label: str | None) -> str:
    return str(
        uuid.uuid5(
            uuid.NAMESPACE_URL,
            f"schematic:edge:{scene_id}:{from_id}:{to_id}:{protocol}:{label or ''}",
        )
    )


def _infer_flags(label: str, node_type: str, raw: dict[str, Any]) -> tuple[bool, bool, int]:
    lower = f"{label} {node_type}".lower()
    is_public = bool(
        raw.get(
            "is_public",
            node_type in {"client", "gateway", "cdn", "load_balancer", "edge", "external"}
            or any(tok in lower for tok in ("client", "browser", "mobile", "public", "ingress", "cdn")),
        )
    )
    has_auth = bool(raw.get("has_auth", node_type not in {"client", "external"}))
    try:
        redundancy = max(1, int(raw.get("redundancy", 1)))
    except (TypeError, ValueError):
        redundancy = 1
    return is_public, has_auth, redundancy


def extract_deduplicated_graph(
    scene_id: str,
    config_json: dict[str, Any] | None = None,
    explicit_nodes: list[dict[str, Any]] | None = None,
    explicit_edges: list[dict[str, Any]] | None = None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]], dict[int, list[str]], dict[int, list[str]], dict[int, Any]]:
    """
    Extract deduplicated nodes and validated edges from explicit payloads or scene.config_json.
    Returns (nodes_list, edges_list, stage_focus_nodes, stage_focus_edges, stage_cameras).
    """
    cfg = config_json if isinstance(config_json, dict) else {}
    key_to_db_id: dict[str, str] = {}
    label_to_db_id: dict[str, str] = {}
    nodes_by_id: dict[str, dict[str, Any]] = {}
    edges_by_id: dict[str, dict[str, Any]] = {}
    raw_idx = 0

    def register_node(raw: Any) -> str | None:
        nonlocal raw_idx
        if isinstance(raw, str):
            raw_dict: dict[str, Any] = {"id": raw, "label": raw}
        elif isinstance(raw, dict):
            raw_dict = raw
        else:
            return None

        raw_idx += 1
        label = str(
            raw_dict.get("plainName")
            or raw_dict.get("label")
            or raw_dict.get("title")
            or raw_dict.get("id")
            or f"Node {raw_idx}"
        ).strip()
        raw_id = str(raw_dict.get("id") or label.lower().replace(" ", "_")).strip()
        node_type = str(
            raw_dict.get("kind") or raw_dict.get("node_type") or raw_dict.get("type") or "service"
        ).strip().lower()

        # Preserve UUIDs if already minted by this service, else mint deterministic UUIDv5 per scene
        if raw_id in nodes_by_id:
            db_id = raw_id
        else:
            db_id = key_to_db_id.get(raw_id) or _node_db_id(scene_id, raw_id)

        key_to_db_id[raw_id] = db_id
        label_to_db_id.setdefault(label.lower(), db_id)

        if db_id not in nodes_by_id:
            is_public, has_auth, redundancy = _infer_flags(label, node_type, raw_dict)
            meta = dict(raw_dict.get("meta") or {})
            meta.setdefault("local_id", raw_id)
            if raw_dict.get("role") and "role" not in meta:
                meta["role"] = raw_dict["role"]
            if raw_dict.get("action") and "action" not in meta:
                meta["action"] = raw_dict["action"]
            if raw_dict.get("kind") and "kind" not in meta:
                meta["kind"] = raw_dict["kind"]
            if raw_dict.get("description") and "description" not in meta:
                meta["description"] = raw_dict["description"]
            elif raw_dict.get("role") and "description" not in meta:
                meta["description"] = raw_dict["role"]
            nodes_by_id[db_id] = {
                "id": db_id,
                "scene_id": scene_id,
                "label": label,
                "node_type": node_type,
                "position_hint": raw_dict.get("position_hint"),
                "redundancy": redundancy,
                "is_public": is_public,
                "has_auth": has_auth,
                "meta": meta,
            }
        return db_id

    def resolve_node_ref(ref: str) -> str | None:
        ref_clean = ref.strip()
        if not ref_clean:
            return None
        if ref_clean in nodes_by_id:
            return ref_clean
        return key_to_db_id.get(ref_clean) or label_to_db_id.get(ref_clean.lower())

    def register_edge(raw: Any) -> str | None:
        if not isinstance(raw, dict):
            return None
        src_raw = str(raw.get("from_node") or raw.get("from") or raw.get("from_node_id") or raw.get("source_id") or "").strip()
        dst_raw = str(raw.get("to_node") or raw.get("to") or raw.get("to_node_id") or raw.get("target_id") or "").strip()
        src_id = resolve_node_ref(src_raw)
        dst_id = resolve_node_ref(dst_raw)
        if not src_id or not dst_id or src_id not in nodes_by_id or dst_id not in nodes_by_id:
            return None

        protocol = str(raw.get("protocol") or "HTTPS").strip() or "HTTPS"
        try:
            latency_ms = max(1, int(raw.get("latency_ms", raw.get("latencyMs", 20))))
        except (TypeError, ValueError):
            latency_ms = 20
        label = raw.get("label") if raw.get("label") is not None else raw.get("whatMoves")
        label_str = str(label) if label is not None else None
        edge_id = _edge_db_id(scene_id, src_id, dst_id, protocol, label_str)
        if edge_id not in edges_by_id:
            edges_by_id[edge_id] = {
                "id": edge_id,
                "scene_id": scene_id,
                "from_node_id": src_id,
                "to_node_id": dst_id,
                "protocol": protocol,
                "latency_ms": latency_ms,
                "label": label_str,
            }
        return edge_id

    for n in explicit_nodes or []:
        register_node(n)
    for n in cfg.get("nodes", []) or []:
        register_node(n)

    cfg_stages = cfg.get("stages", []) or []
    stage_focus_nodes: dict[int, list[str]] = {}
    stage_focus_edges: dict[int, list[str]] = {}
    stage_cameras: dict[int, Any] = {}

    for idx, stg in enumerate(cfg_stages):
        if not isinstance(stg, dict):
            continue
        f_nodes: list[str] = []
        for n in stg.get("nodes", []) or []:
            nid = register_node(n)
            if nid and nid not in f_nodes:
                f_nodes.append(nid)
        for fn in (
            stg.get("focusNodeIds")
            or stg.get("focus_node_ids")
            or stg.get("actors")
            or []
        ):
            resolved = resolve_node_ref(str(fn))
            if resolved and resolved not in f_nodes:
                f_nodes.append(resolved)
        stage_focus_nodes[idx] = f_nodes
        stage_cameras[idx] = stg.get("camera_keyframe") or stg.get("cameraKeyframe")

    for e in explicit_edges or []:
        register_edge(e)
    for e in (cfg.get("edges", []) or []) + (cfg.get("connections", []) or []):
        register_edge(e)

    for idx, stg in enumerate(cfg_stages):
        if not isinstance(stg, dict):
            continue
        f_edges: list[str] = []
        for conn in (stg.get("connections", []) or []) + (stg.get("edges", []) or []):
            eid = register_edge(conn)
            if eid and eid not in f_edges:
                f_edges.append(eid)
        stage_focus_edges[idx] = f_edges

    return (
        list(nodes_by_id.values()),
        list(edges_by_id.values()),
        stage_focus_nodes,
        stage_focus_edges,
        stage_cameras,
    )


async def sync_scene_graph(
    db: AsyncSession,
    scene: Scene,
    explicit_nodes: list[dict[str, Any]] | None = None,
    explicit_edges: list[dict[str, Any]] | None = None,
) -> tuple[list[Node], list[Edge]]:
    """
    Replace/synchronize scene.nodes, scene.edges, and existing stage focus mappings
    from explicit payloads or scene.config_json.
    """
    nodes_data, edges_data, stage_fn, stage_fe, stage_cams = extract_deduplicated_graph(
        scene_id=scene.id,
        config_json=scene.config_json,
        explicit_nodes=explicit_nodes,
        explicit_edges=explicit_edges,
    )

    if not nodes_data and not explicit_nodes and not (isinstance(scene.config_json, dict) and scene.config_json.get("stages")):
        return [], []

    await db.execute(delete(Edge).where(Edge.scene_id == scene.id))
    await db.execute(delete(Node).where(Node.scene_id == scene.id))
    await db.flush()

    created_nodes: list[Node] = []
    for n in nodes_data:
        node_obj = Node(**n)
        db.add(node_obj)
        created_nodes.append(node_obj)
    await db.flush()

    created_edges: list[Edge] = []
    for e in edges_data:
        edge_obj = Edge(**e)
        db.add(edge_obj)
        created_edges.append(edge_obj)

    res_stages = await db.execute(
        select(Stage).where(Stage.scene_id == scene.id).order_by(Stage.order_index)
    )
    existing_stages = res_stages.scalars().all()
    cfg_stages = (scene.config_json or {}).get("stages", []) if isinstance(scene.config_json, dict) else []
    cfg_idx_by_id = {
        str(stg.get("id")): idx
        for idx, stg in enumerate(cfg_stages)
        if isinstance(stg, dict) and stg.get("id")
    }
    for stg in existing_stages:
        mapped_idx = cfg_idx_by_id.get(str(stg.id), stg.order_index)
        if mapped_idx in stage_fn:
            stg.focus_node_ids = stage_fn[mapped_idx]
        if mapped_idx in stage_fe:
            stg.focus_edge_ids = stage_fe[mapped_idx]
        if mapped_idx in stage_cams and stage_cams[mapped_idx] is not None:
            stg.camera_keyframe = stage_cams[mapped_idx]

    await db.flush()
    return created_nodes, created_edges


def scene_graph_to_analysis_inputs(scene: Scene) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """
    Build normalized node dicts & connection dicts prioritizing first-class DB tables
    (`scene.nodes`, `scene.edges`), falling back to `scene.config_json` / `scene.stages` only when empty.
    """
    if getattr(scene, "nodes", None):
        node_dicts = [
            {
                "id": n.id,
                "title": n.label,
                "label": n.label,
                "type": n.node_type,
                "node_type": n.node_type,
                "redundancy": n.redundancy,
                "is_public": n.is_public,
                "has_auth": n.has_auth,
                "description": (n.meta or {}).get("description", ""),
            }
            for n in scene.nodes
        ]
        edge_dicts = [
            {
                "source_id": e.from_node_id,
                "target_id": e.to_node_id,
                "from_node": e.from_node_id,
                "to_node": e.to_node_id,
                "protocol": (e.protocol or "https").lower(),
                "encrypted": (e.protocol or "").lower() not in {"http", "tcp"},
                "sync": (e.protocol or "").lower() not in {"kafka", "amqp", "queue", "async", "event", "pubsub"},
                "latency_ms": e.latency_ms,
                "label": e.label,
            }
            for e in (getattr(scene, "edges", None) or [])
        ]
        return node_dicts, edge_dicts

    # Fallback for scenes created solely with config_json/stages
    cfg = scene.config_json if isinstance(scene.config_json, dict) else {}
    nodes_data, edges_data, _, _, _ = extract_deduplicated_graph(scene.id, cfg)
    if nodes_data:
        node_dicts = [
            {
                "id": n["id"],
                "title": n["label"],
                "label": n["label"],
                "type": n["node_type"],
                "node_type": n["node_type"],
                "redundancy": n["redundancy"],
                "is_public": n["is_public"],
                "has_auth": n["has_auth"],
                "description": (n.get("meta") or {}).get("description", ""),
            }
            for n in nodes_data
        ]
        edge_dicts = [
            {
                "source_id": e["from_node_id"],
                "target_id": e["to_node_id"],
                "from_node": e["from_node_id"],
                "to_node": e["to_node_id"],
                "protocol": (e.get("protocol") or "https").lower(),
                "encrypted": (e.get("protocol") or "").lower() not in {"http", "tcp"},
                "sync": (e.get("protocol") or "").lower() not in {"kafka", "amqp", "queue", "async", "event", "pubsub"},
                "latency_ms": e.get("latency_ms", 20),
                "label": e.get("label"),
            }
            for e in edges_data
        ]
        return node_dicts, edge_dicts

    cfg_stages = cfg.get("stages", [])
    if cfg_stages:
        return cfg_stages, cfg.get("connections", [])
    return [
        {"id": s.id, "title": s.title, "description": s.description or ""}
        for s in (getattr(scene, "stages", None) or [])
    ], []
