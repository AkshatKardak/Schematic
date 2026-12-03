import logging
from typing import Dict, Any, Optional
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.scene import Scene
from app.models.stage import Stage
from app.models.node import Node
from app.models.edge import Edge
from app.models.simulation import SimulationDefinition, SimulationRun, SimulationEvent
from app.schemas.simulation import SimulationStepConfig, SimulationMode

logger = logging.getLogger(__name__)




async def get_or_create_default_simulation(
    db: AsyncSession, scene: Scene
) -> SimulationDefinition:
    res = await db.execute(
        select(SimulationDefinition).where(SimulationDefinition.scene_id == scene.id)
    )
    sim = res.scalar_one_or_none()
    if sim:
        return sim

    # Create default declarative steps using first-class graph edges/nodes when present, falling back to stages
    res_stages = await db.execute(
        select(Stage).where(Stage.scene_id == scene.id).order_by(Stage.order_index)
    )
    stages = res_stages.scalars().all()
    res_nodes = await db.execute(select(Node).where(Node.scene_id == scene.id))
    graph_nodes = {n.id: n for n in res_nodes.scalars().all()}
    res_edges = await db.execute(select(Edge).where(Edge.scene_id == scene.id))
    graph_edges = res_edges.scalars().all()

    default_steps = []
    if graph_edges and graph_nodes:
        node_stage_map: dict[str, str | None] = {}
        for stg in stages:
            for nid in (stg.focus_node_ids or []):
                node_stage_map.setdefault(nid, stg.id)
        for idx, edge in enumerate(graph_edges):
            src = graph_nodes.get(edge.from_node_id)
            dst = graph_nodes.get(edge.to_node_id)
            src_label = src.label if src else edge.from_node_id
            dst_label = dst.label if dst else edge.to_node_id
            proto = (edge.protocol or "HTTPS").lower()
            action = (
                "database_query"
                if (dst and dst.node_type in {"database", "storage"}) or "sql" in proto
                else "queue_publish"
                if (dst and dst.node_type == "queue") or proto in {"kafka", "amqp", "event"}
                else "http_request"
            )
            dur = max(10, int(edge.latency_ms or 20))
            default_steps.append({
                "stage_id": node_stage_map.get(edge.from_node_id) or (stages[0].id if stages else None),
                "step_index": idx,
                "action": action,
                "method": "QUERY" if action == "database_query" else "PUBLISH" if action == "queue_publish" else "POST",
                "path": f"/{src_label.lower().replace(' ', '-')}->{dst_label.lower().replace(' ', '-')}",
                "headers": {"Content-Type": "application/json", "X-Protocol": edge.protocol},
                "input_payload": {"from": src_label, "to": dst_label, "protocol": edge.protocol},
                "mock_response": {"status": "ok", "target": dst_label, "latency_ms": dur},
                "illustrative_response": {"status": "ok", "target": dst_label, "latency_ms": dur},
                "expected_status": 200,
                "duration_ms": dur,
                "success_rate": 1.0,
                "retry_count": 0,
            })
    else:
        for idx, stg in enumerate(stages):
            default_steps.append({
                "stage_id": stg.id,
                "step_index": idx,
                "action": "http_request" if idx == 0 else "database_query" if "data" in stg.title.lower() else "service_call",
                "method": "POST" if idx == 0 else "GET",
                "path": f"/api/stage/{idx+1}",
                "headers": {"Content-Type": "application/json"},
                "input_payload": {"stage_title": stg.title, "payload_id": f"req_{idx+100}"},
                "mock_response": {"status": "ok", "processed_by": stg.title, "latency_ms": 45 + (idx * 15)},
                "illustrative_response": {"status": "ok", "processed_by": stg.title, "latency_ms": 45 + (idx * 15)},
                "expected_status": 200,
                "duration_ms": 120 + (idx * 30),
                "success_rate": 1.0,
                "retry_count": 0,
            })

    if not default_steps:
        default_steps = [
            {
                "stage_id": None,
                "step_index": 0,
                "action": "http_request",
                "method": "GET",
                "path": "/api/health",
                "headers": {"Accept": "application/json"},
                "input_payload": {"test": "ping"},
                "mock_response": {"status": "ok"},
                "illustrative_response": {"status": "ok"},
                "expected_status": 200,
                "duration_ms": 50,
                "success_rate": 1.0,
            }
        ]

    sim = SimulationDefinition(
        scene_id=scene.id,
        name=f"Interactive Simulation — {scene.title or 'Scene'}",
        description="Declarative step-by-step API & System simulation flow.",
        flow_type="http",
        steps_config=default_steps,
    )
    db.add(sim)
    await db.flush()
    return sim


async def execute_simulation_run(
    db: AsyncSession,
    simulation_def: SimulationDefinition,
    user_id: int,
    mode: SimulationMode = SimulationMode.DECLARED,
    trace_payload: Optional[Dict[str, Any]] = None,
) -> SimulationRun:
    """
    Executes a simulation run.
    - DECLARED mode: Deterministic explainer walkthrough; records declared step configs and metrics.
    - REPLAY mode: Replays real recorded traces (stubbed with NotImplementedError).
    """
    mode_str = mode.value if isinstance(mode, SimulationMode) else str(mode)

    if mode_str == SimulationMode.REPLAY.value or mode == SimulationMode.REPLAY:
        raise NotImplementedError("Trace replay mode is not implemented yet")

    run = SimulationRun(
        simulation_definition_id=simulation_def.id,
        scene_id=simulation_def.scene_id,
        user_id=user_id,
        mode=mode_str,
        status="running",
        started_at=datetime.now(timezone.utc),
    )
    db.add(run)
    await db.flush()

    total_ms = 0
    all_success = True
    event_records = []

    steps = simulation_def.steps_config or []
    for idx, step_dict in enumerate(steps):
        step_cfg = SimulationStepConfig.model_validate(step_dict)
        dur = step_cfg.duration_ms
        total_ms += dur

        # Deterministic status based on declared expected_status and error_message
        if step_cfg.error_message or step_cfg.expected_status >= 400:
            status_str = "failed"
            error_msg = step_cfg.error_message or f"HTTP {step_cfg.expected_status} error"
            all_success = False
        elif step_cfg.retry_count > 0:
            status_str = "retried"
            error_msg = None
        else:
            status_str = "success"
            error_msg = None

        response_payload = (
            step_cfg.illustrative_response
            or step_cfg.mock_response
            if status_str != "failed"
            else {"error": error_msg}
        )

        event = SimulationEvent(
            run_id=run.id,
            stage_id=step_cfg.stage_id,
            step_index=idx,
            action=step_cfg.action,
            status=status_str,
            duration_ms=dur,
            request_payload=step_cfg.input_payload,
            response_payload=response_payload,
            error_message=error_msg,
            timestamp=datetime.now(timezone.utc),
        )
        db.add(event)
        event_records.append(event)

    run.status = "completed" if all_success else "failed"
    run.success = all_success
    run.total_duration_ms = total_ms
    run.completed_at = datetime.now(timezone.utc)
    run.summary = {
        "mode": mode_str,
        "total_steps": len(steps),
        "successful_steps": sum(1 for e in event_records if e.status == "success"),
        "failed_steps": sum(1 for e in event_records if e.status == "failed"),
        "retried_steps": sum(1 for e in event_records if e.status == "retried"),
        "total_duration_ms": total_ms,
    }

    await db.flush()

    res_run = await db.execute(
        select(SimulationRun).where(SimulationRun.id == run.id).options(selectinload(SimulationRun.events))
    )
    return res_run.scalar_one()
