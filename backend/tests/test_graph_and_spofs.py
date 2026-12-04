"""Tests for first-class graph tables (nodes, edges, stage focus) and exact SPOF checks."""
import json
import pytest
import sqlalchemy as sa
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine

from app.ml.graph_intelligence import ArchitectureEdge, ArchitectureNode, TopologyGraphAnalyzer


@pytest.mark.asyncio
async def test_scene_creation_deduplicates_nodes_and_exposes_exact_spofs(client: AsyncClient):
    reg = await client.post(
        "/api/v1/auth/register",
        json={"email": "graph_tester@example.com", "password": "password123", "name": "Graph Tester"},
    )
    assert reg.status_code in (200, 201)
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    proj = await client.post("/api/projects", headers=headers, json={"name": "Payments Mesh"})
    assert proj.status_code in (200, 201)
    project_id = proj.json()["id"]

    # Three stages sharing the same "payments-db" node
    cfg = {
        "template": "linear_pipeline",
        "stages": [
            {
                "title": "Checkout Ingress",
                "nodes": [
                    {"id": "edge", "label": "API Gateway", "type": "gateway", "is_public": True},
                    {"id": "payments-db", "label": "payments-db", "type": "database", "redundancy": 1},
                ],
                "connections": [{"from_node": "edge", "to_node": "payments-db", "protocol": "SQL", "latency_ms": 35}],
            },
            {
                "title": "Settlement Workers",
                "nodes": [
                    {"id": "worker", "label": "Settlement Worker", "type": "service"},
                    {"id": "payments-db", "label": "payments-db", "type": "database", "redundancy": 1},
                ],
                "connections": [{"from_node": "payments-db", "to_node": "worker", "protocol": "gRPC", "latency_ms": 15}],
            },
            {
                "title": "Reconciliation Sink",
                "nodes": [
                    {"id": "ledger", "label": "Audit Ledger", "type": "service"},
                    {"id": "payments-db", "label": "payments-db", "type": "database", "redundancy": 1},
                ],
                "connections": [{"from_node": "payments-db", "to_node": "ledger", "protocol": "HTTPS", "latency_ms": 25}],
            },
        ],
    }

    res = await client.post(
        f"/api/projects/{project_id}/scenes",
        headers=headers,
        json={"title": "Payments Topology", "template_type": "linear_pipeline", "config_json": cfg},
    )
    assert res.status_code == 201
    scene = res.json()

    # Shared DB must be deduplicated into a single Node row across all stages
    assert len(scene["nodes"]) == 4
    db_nodes = [n for n in scene["nodes"] if n["label"] == "payments-db"]
    assert len(db_nodes) == 1
    assert len(scene["edges"]) == 3

    # Exact deterministic SPOF endpoint
    spofs_res = await client.get(f"/api/scenes/{scene['id']}/spofs", headers=headers)
    assert spofs_res.status_code == 200
    spof_payload = spofs_res.json()
    assert spof_payload["method"] == "exact_graph_analysis"
    assert spof_payload["dominator_tree"]
    assert spof_payload["min_cut"] is not None

    db_spofs = [s for s in spof_payload["spofs"] if s["title"] == "payments-db"]
    assert len(db_spofs) == 1
    assert "payments-db is a single point of failure: removing it disconnects 2 of 3 services from ingress." == db_spofs[0]["explanation"]

    # Health endpoint returns numeric graph-backed score with node-specific findings
    health_res = await client.get(f"/api/scenes/{scene['id']}/health", headers=headers)
    assert health_res.status_code == 200
    health_payload = health_res.json()
    assert isinstance(health_payload["score"], int)
    assert 0 <= health_payload["score"] < 100
    assert health_payload["method"] == "deterministic_graph_checks"
    assert any("payments-db" in f["message"] for f in health_payload["findings"])


def test_dominator_tree_and_min_cut_human_readable():
    nodes = [
        ArchitectureNode(id="ingress", title="ingress", role="ingress", is_public=True, redundancy=2),
        ArchitectureNode(id="payments-db", title="payments-db", role="database", redundancy=1),
        ArchitectureNode(id="s1", title="svc-1", role="service", redundancy=1),
        ArchitectureNode(id="s2", title="svc-2", role="service", redundancy=1),
        ArchitectureNode(id="s3", title="svc-3", role="service", redundancy=1),
        ArchitectureNode(id="s4", title="svc-4", role="service", redundancy=1),
        ArchitectureNode(id="s5", title="svc-5", role="service", redundancy=2),
        ArchitectureNode(id="s6", title="svc-6", role="service", redundancy=2),
    ]
    edges = [
        ArchitectureEdge(source_id="ingress", target_id="payments-db"),
        ArchitectureEdge(source_id="payments-db", target_id="s1"),
        ArchitectureEdge(source_id="payments-db", target_id="s2"),
        ArchitectureEdge(source_id="payments-db", target_id="s3"),
        ArchitectureEdge(source_id="payments-db", target_id="s4"),
        ArchitectureEdge(source_id="ingress", target_id="s5"),
        ArchitectureEdge(source_id="s5", target_id="s6"),
    ]
    result = TopologyGraphAnalyzer(nodes, edges).analyze()
    assert result.min_cut is not None
    assert result.min_cut["node_id"] == "payments-db"
    assert result.min_cut["disconnected_count"] == 4
    pay_spof = [s for s in result.spof_nodes if s["node_id"] == "payments-db"][0]
    assert pay_spof["explanation"] == "payments-db is a single point of failure: removing it disconnects 4 of 7 services from ingress."
    assert pay_spof["is_dominator"] is True
    assert pay_spof["is_articulation_point"] is True


@pytest.mark.asyncio
async def test_migration_0008_deduplicates_shared_node_across_stages(tmp_path):
    """Run Alembic 0008 upgrade -> downgrade -> upgrade against a seeded pre-0008 DB."""
    import os
    import sqlite3
    import subprocess
    import sys
    from app.db.base import Base
    from app.models.project import Project
    from app.models.user import User
    from sqlalchemy.ext.asyncio import AsyncSession

    db_file = tmp_path / "mig_test.db"
    db_url = f"sqlite+aiosqlite:///{db_file}"

    eng = create_async_engine(db_url)
    async with eng.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSession(eng) as sess:
        u = User(email="mig@example.com", password_hash="x")
        sess.add(u)
        await sess.flush()
        p = Project(owner_id=u.id, name="MigProject")
        sess.add(p)
        await sess.commit()
    async with eng.begin() as conn:
        await conn.execute(sa.text("DROP TABLE edges"))
        await conn.execute(sa.text("DROP TABLE nodes"))
        await conn.execute(sa.text("ALTER TABLE stages DROP COLUMN focus_node_ids"))
        await conn.execute(sa.text("ALTER TABLE stages DROP COLUMN camera_keyframe"))
        await conn.execute(sa.text("ALTER TABLE stages DROP COLUMN focus_edge_ids"))
        cfg = {
            "template": "linear_pipeline",
            "stages": [
                {"id": "stg1", "title": "Stage 1", "nodes": [{"id": "shared-db", "label": "Shared DB", "type": "database"}], "connections": []},
                {"id": "stg2", "title": "Stage 2", "nodes": [{"id": "shared-db", "label": "Shared DB", "type": "database"}], "connections": []},
                {"id": "stg3", "title": "Stage 3", "nodes": [{"id": "shared-db", "label": "Shared DB", "type": "database"}], "connections": []},
            ],
        }
        await conn.execute(
            sa.text("INSERT INTO scenes (id, project_id, title, template_type, config_json, status, created_at, updated_at) VALUES ('sc1', 1, 'S', 'linear_pipeline', :cfg, 'draft', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)"),
            {"cfg": json.dumps(cfg)},
        )
        await conn.execute(
            sa.text("INSERT INTO stages (id, scene_id, order_index, title) VALUES ('stg1', 'sc1', 0, 'Stage 1'), ('stg2', 'sc1', 1, 'Stage 2'), ('stg3', 'sc1', 2, 'Stage 3')")
        )
    await eng.dispose()

    env = dict(os.environ, DATABASE_URL=db_url)
    for args in (["stamp", "0007"], ["upgrade", "head"], ["downgrade", "0007"], ["upgrade", "head"]):
        proc = subprocess.run([sys.executable, "-m", "alembic", *args], env=env, capture_output=True, text=True, check=True)
        assert proc.returncode == 0

    conn_raw = sqlite3.connect(db_file)
    nodes = conn_raw.execute("SELECT id, label FROM nodes").fetchall()
    stages = conn_raw.execute("SELECT focus_node_ids FROM stages ORDER BY order_index").fetchall()
    conn_raw.close()

    assert len(nodes) == 1
    assert nodes[0][1] == "Shared DB"
    for (fn_json,) in stages:
        assert nodes[0][0] in json.loads(fn_json)


@pytest.mark.asyncio
async def test_patch_scene_syncs_stage_edits_for_reload(client: AsyncClient):
    reg = await client.post(
        "/api/v1/auth/register",
        json={"email": "autosave_tester@example.com", "password": "password123", "name": "Autosave User"},
    )
    assert reg.status_code in (200, 201)
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    proj = await client.post("/api/projects", headers=headers, json={"name": "Autosave Story"})
    assert proj.status_code in (200, 201)
    pid = proj.json()["id"]

    create_res = await client.post(
        f"/api/projects/{pid}/scenes",
        headers=headers,
        json={
            "title": "Story",
            "template_type": "linear_pipeline",
            "config_json": {
                "template": "linear_pipeline",
                "stages": [
                    {"title": "Initial Step", "description": "Original desc", "color": "#4CB8C4"}
                ],
            },
        },
    )
    assert create_res.status_code == 201
    scene_id = create_res.json()["id"]

    # Create initial stage row then patch config_json stages (as editor autosave does)
    stg_res = await client.post(
        f"/api/scenes/{scene_id}/stages",
        headers=headers,
        json={"title": "Initial Step", "description": "Original desc", "order_index": 0, "color": "#4CB8C4"},
    )
    assert stg_res.status_code in (200, 201)
    stg_id = stg_res.json()["id"]

    patch_res = await client.patch(
        f"/api/scenes/{scene_id}",
        headers=headers,
        json={
            "template_type": "linear_pipeline",
            "config_json": {
                "template": "linear_pipeline",
                "stages": [
                    {"id": stg_id, "title": "Edited Autosaved Step", "description": "Saved caption", "color": "#A67C3D"}
                ],
            },
        },
    )
    assert patch_res.status_code == 200

    reloaded = await client.get(f"/api/scenes/{scene_id}", headers=headers)
    assert reloaded.status_code == 200
    stages = reloaded.json()["stages"]
    assert len(stages) == 1
    assert stages[0]["title"] == "Edited Autosaved Step"
    assert stages[0]["description"] == "Saved caption"
