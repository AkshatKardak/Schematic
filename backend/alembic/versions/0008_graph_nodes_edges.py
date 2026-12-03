"""Lift graph nodes and edges out of stage JSON into first-class tables

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-03 12:00:00.000000+00:00

"""
from __future__ import annotations

import json
import logging
import uuid
from typing import Any, Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

logger = logging.getLogger("alembic.runtime.migration")

revision: str = "0008"
down_revision: Union[str, None] = "0007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

JsonType = sa.JSON().with_variant(postgresql.JSONB(astext_type=sa.Text()), "postgresql")


def _parse_json_value(val: Any) -> Any:
    if val is None:
        return None
    if isinstance(val, str):
        try:
            return json.loads(val)
        except Exception:
            return None
    return val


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


def upgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)
    tables = set(insp.get_table_names())

    # 1. Create nodes table
    if "nodes" not in tables:
        op.create_table(
            "nodes",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("scene_id", sa.String(), nullable=False),
            sa.Column("label", sa.String(), nullable=False),
            sa.Column("node_type", sa.String(), nullable=False, server_default="service"),
            sa.Column("position_hint", JsonType, nullable=True),
            sa.Column("redundancy", sa.Integer(), nullable=False, server_default="1"),
            sa.Column("is_public", sa.Boolean(), nullable=False, server_default=sa.text("false")),
            sa.Column("has_auth", sa.Boolean(), nullable=False, server_default=sa.text("true")),
            sa.Column("meta", JsonType, nullable=False, server_default="{}"),
            sa.ForeignKeyConstraint(["scene_id"], ["scenes.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_nodes_scene_id", "nodes", ["scene_id"])

    # 2. Create edges table
    if "edges" not in tables:
        op.create_table(
            "edges",
            sa.Column("id", sa.String(), nullable=False),
            sa.Column("scene_id", sa.String(), nullable=False),
            sa.Column("from_node_id", sa.String(), nullable=False),
            sa.Column("to_node_id", sa.String(), nullable=False),
            sa.Column("protocol", sa.String(), nullable=False, server_default="HTTPS"),
            sa.Column("latency_ms", sa.Integer(), nullable=False, server_default="20"),
            sa.Column("label", sa.String(), nullable=True),
            sa.ForeignKeyConstraint(["scene_id"], ["scenes.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["from_node_id"], ["nodes.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["to_node_id"], ["nodes.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_edges_scene_id", "edges", ["scene_id"])
        op.create_index("ix_edges_from_node_id", "edges", ["from_node_id"])
        op.create_index("ix_edges_to_node_id", "edges", ["to_node_id"])

    # 3. Extend stages table
    stage_cols = {c["name"] for c in insp.get_columns("stages")}
    with op.batch_alter_table("stages") as batch_op:
        if "focus_node_ids" not in stage_cols:
            batch_op.add_column(sa.Column("focus_node_ids", JsonType, nullable=False, server_default="[]"))
        if "camera_keyframe" not in stage_cols:
            batch_op.add_column(sa.Column("camera_keyframe", JsonType, nullable=True))
        if "focus_edge_ids" not in stage_cols:
            batch_op.add_column(sa.Column("focus_edge_ids", JsonType, nullable=False, server_default="[]"))

    # 4. Idempotent data migration: lift and deduplicate nodes/edges from scene config_json
    scenes_rows = bind.execute(sa.text("SELECT id, config_json FROM scenes")).fetchall()
    for scene_row in scenes_rows:
        scene_id = scene_row[0]
        cfg = _parse_json_value(scene_row[1]) or {}
        if not isinstance(cfg, dict):
            cfg = {}

        stage_rows = bind.execute(
            sa.text("SELECT id, order_index, title FROM stages WHERE scene_id = :sid ORDER BY order_index"),
            {"sid": scene_id},
        ).fetchall()

        existing_nodes = bind.execute(
            sa.text("SELECT id, meta FROM nodes WHERE scene_id = :sid"),
            {"sid": scene_id},
        ).fetchall()
        existing_node_ids = {r[0] for r in existing_nodes}

        existing_edge_ids = {
            r[0]
            for r in bind.execute(
                sa.text("SELECT id FROM edges WHERE scene_id = :sid"),
                {"sid": scene_id},
            ).fetchall()
        }

        raw_node_count = 0
        key_to_db_id: dict[str, str] = {}
        label_to_db_id: dict[str, str] = {}
        nodes_to_insert: dict[str, dict[str, Any]] = {}
        edges_to_insert: dict[str, dict[str, Any]] = {}

        def register_raw_node(raw: Any, stage_idx: int) -> str | None:
            nonlocal raw_node_count
            if isinstance(raw, str):
                raw_dict: dict[str, Any] = {"id": raw, "label": raw}
            elif isinstance(raw, dict):
                raw_dict = raw
            else:
                return None

            raw_node_count += 1
            label = str(raw_dict.get("label") or raw_dict.get("title") or raw_dict.get("id") or f"Node {raw_node_count}").strip()
            raw_id = str(raw_dict.get("id") or label.lower().replace(" ", "_")).strip()
            node_type = str(raw_dict.get("type") or raw_dict.get("node_type") or "service").strip().lower()

            db_id = _node_db_id(scene_id, raw_id)
            key_to_db_id[raw_id] = db_id
            label_to_db_id.setdefault(label.lower(), db_id)

            if db_id not in nodes_to_insert:
                is_public, has_auth, redundancy = _infer_flags(label, node_type, raw_dict)
                pos_hint = raw_dict.get("position_hint")
                meta = dict(raw_dict.get("meta") or {})
                meta["local_id"] = raw_id
                if raw_dict.get("description") and "description" not in meta:
                    meta["description"] = raw_dict["description"]
                nodes_to_insert[db_id] = {
                    "id": db_id,
                    "scene_id": scene_id,
                    "label": label,
                    "node_type": node_type,
                    "position_hint": pos_hint,
                    "redundancy": redundancy,
                    "is_public": is_public,
                    "has_auth": has_auth,
                    "meta": meta,
                }
            return db_id

        def register_raw_edge(raw: Any) -> str | None:
            if not isinstance(raw, dict):
                return None
            src_raw = str(raw.get("from_node") or raw.get("from") or raw.get("from_node_id") or "").strip()
            dst_raw = str(raw.get("to_node") or raw.get("to") or raw.get("to_node_id") or "").strip()
            if not src_raw or not dst_raw:
                return None
            src_id = key_to_db_id.get(src_raw) or label_to_db_id.get(src_raw.lower())
            dst_id = key_to_db_id.get(dst_raw) or label_to_db_id.get(dst_raw.lower())
            if not src_id or not dst_id or src_id not in nodes_to_insert or dst_id not in nodes_to_insert:
                return None
            protocol = str(raw.get("protocol") or "HTTPS").strip() or "HTTPS"
            try:
                latency_ms = max(1, int(raw.get("latency_ms", raw.get("latencyMs", 20))))
            except (TypeError, ValueError):
                latency_ms = 20
            label = raw.get("label")
            edge_id = _edge_db_id(scene_id, src_id, dst_id, protocol, str(label) if label is not None else None)
            if edge_id not in edges_to_insert:
                edges_to_insert[edge_id] = {
                    "id": edge_id,
                    "scene_id": scene_id,
                    "from_node_id": src_id,
                    "to_node_id": dst_id,
                    "protocol": protocol,
                    "latency_ms": latency_ms,
                    "label": str(label) if label is not None else None,
                }
            return edge_id

        for top_n in cfg.get("nodes", []) or []:
            register_raw_node(top_n, -1)

        cfg_stages = cfg.get("stages", []) or []
        stage_focus_nodes: dict[int, list[str]] = {}
        stage_focus_edges: dict[int, list[str]] = {}
        stage_cameras: dict[int, Any] = {}

        for idx, stg in enumerate(cfg_stages):
            if not isinstance(stg, dict):
                continue
            focus_n: list[str] = []
            for n in stg.get("nodes", []) or []:
                nid = register_raw_node(n, idx)
                if nid and nid not in focus_n:
                    focus_n.append(nid)
            for fn in stg.get("focusNodeIds", stg.get("focus_node_ids", [])) or []:
                resolved = key_to_db_id.get(str(fn)) or label_to_db_id.get(str(fn).lower())
                if resolved and resolved not in focus_n:
                    focus_n.append(resolved)
            stage_focus_nodes[idx] = focus_n
            stage_cameras[idx] = stg.get("camera_keyframe") or stg.get("cameraKeyframe")

        for top_e in cfg.get("edges", []) or cfg.get("connections", []) or []:
            register_raw_edge(top_e)

        for idx, stg in enumerate(cfg_stages):
            if not isinstance(stg, dict):
                continue
            focus_e: list[str] = []
            for conn in (stg.get("connections", []) or []) + (stg.get("edges", []) or []):
                eid = register_raw_edge(conn)
                if eid and eid not in focus_e:
                    focus_e.append(eid)
            stage_focus_edges[idx] = focus_e

        # Invariant assertions per migrated scene
        assert len(nodes_to_insert) == len(set(nodes_to_insert.keys())), f"Duplicate node IDs in scene {scene_id}"
        for edge_payload in edges_to_insert.values():
            assert edge_payload["from_node_id"] in nodes_to_insert
            assert edge_payload["to_node_id"] in nodes_to_insert

        insert_node_stmt = sa.text(
            """
            INSERT INTO nodes (id, scene_id, label, node_type, position_hint, redundancy, is_public, has_auth, meta)
            VALUES (:id, :scene_id, :label, :node_type, :position_hint, :redundancy, :is_public, :has_auth, :meta)
            """
        ).bindparams(
            sa.bindparam("position_hint", type_=JsonType),
            sa.bindparam("meta", type_=JsonType),
        )
        for db_id, payload in nodes_to_insert.items():
            if db_id not in existing_node_ids:
                bind.execute(insert_node_stmt, payload)

        insert_edge_stmt = sa.text(
            """
            INSERT INTO edges (id, scene_id, from_node_id, to_node_id, protocol, latency_ms, label)
            VALUES (:id, :scene_id, :from_node_id, :to_node_id, :protocol, :latency_ms, :label)
            """
        )
        for edge_id, payload in edges_to_insert.items():
            if edge_id not in existing_edge_ids:
                bind.execute(insert_edge_stmt, payload)

        # Match stage DB rows by id first, falling back to order_index
        cfg_stage_by_id = {
            str(stg.get("id")): idx
            for idx, stg in enumerate(cfg_stages)
            if isinstance(stg, dict) and stg.get("id")
        }
        update_stage_stmt = sa.text(
            """
            UPDATE stages
            SET focus_node_ids = :fn,
                focus_edge_ids = :fe,
                camera_keyframe = :cam
            WHERE id = :sid
            """
        ).bindparams(
            sa.bindparam("fn", type_=JsonType),
            sa.bindparam("fe", type_=JsonType),
            sa.bindparam("cam", type_=JsonType),
        )
        for s_row in stage_rows:
            s_id, s_order, _ = s_row
            mapped_idx = cfg_stage_by_id.get(str(s_id), s_order)
            f_nodes = stage_focus_nodes.get(mapped_idx, [])
            f_edges = stage_focus_edges.get(mapped_idx, [])
            cam = stage_cameras.get(mapped_idx)
            bind.execute(
                update_stage_stmt,
                {
                    "fn": f_nodes,
                    "fe": f_edges,
                    "cam": cam,
                    "sid": s_id,
                },
            )

        logger.info(
            "migration 0008 scene=%s raw_nodes=%d deduped_nodes=%d edges=%d",
            scene_id,
            raw_node_count,
            len(nodes_to_insert),
            len(edges_to_insert),
        )


def downgrade() -> None:
    bind = op.get_bind()
    insp = sa.inspect(bind)
    tables = set(insp.get_table_names())

    if "stages" in tables:
        stage_cols = {c["name"] for c in insp.get_columns("stages")}
        with op.batch_alter_table("stages") as batch_op:
            if "focus_edge_ids" in stage_cols:
                batch_op.drop_column("focus_edge_ids")
            if "camera_keyframe" in stage_cols:
                batch_op.drop_column("camera_keyframe")
            if "focus_node_ids" in stage_cols:
                batch_op.drop_column("focus_node_ids")

    if "edges" in tables:
        op.drop_table("edges")

    if "nodes" in tables:
        op.drop_table("nodes")
