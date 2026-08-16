import logging
import asyncio
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.scene import Scene
from app.models.stage import Stage
from app.models.simulation import SimulationDefinition, SimulationRun, SimulationEvent
from app.schemas.simulation import SimulationStepConfig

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

    # Create default declarative steps based on scene stages
    res_stages = await db.execute(
        select(Stage).where(Stage.scene_id == scene.id).order_by(Stage.order_index)
    )
    stages = res_stages.scalars().all()

    default_steps = []
    for idx, stg in enumerate(stages):
        default_steps.append({
            "stage_id": stg.id,
            "step_index": idx,
            "action": "http_request" if idx == 0 else "database_query" if "data" in stg.title.lower() else "service_call",
            "method": "POST" if idx == 0 else "GET",
            "path": f"/api/v1/stage/{idx+1}",
            "headers": {"Content-Type": "application/json", "Authorization": "Bearer eyJhbGci..."},
            "input_payload": {"stage_title": stg.title, "payload_id": f"req_{idx+100}"},
            "mock_response": {"status": "ok", "processed_by": stg.title, "latency_ms": 45 + (idx * 15)},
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
                "path": "/api/v1/health",
                "headers": {"Accept": "application/json"},
                "input_payload": {"test": "ping"},
                "mock_response": {"status": "ok"},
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
) -> SimulationRun:
    """
    Executes a deterministic simulation run safely by reading declarative step JSON configs,
    recording duration, status, request/response payload snapshots, and errors without executing arbitrary code.
    """
    run = SimulationRun(
        simulation_definition_id=simulation_def.id,
        scene_id=simulation_def.scene_id,
        user_id=user_id,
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

        status_str = "success"
        error_msg = None

        if step_cfg.success_rate < 1.0 and idx == len(steps) - 1:
            # Simulated retry or failure condition demonstration
            if step_cfg.retry_count > 0:
                status_str = "retried"
            else:
                status_str = "failed"
                all_success = False
                error_msg = "Simulated stage timeout / 503 Service Unavailable"

        event = SimulationEvent(
            run_id=run.id,
            stage_id=step_cfg.stage_id,
            step_index=idx,
            action=step_cfg.action,
            status=status_str,
            duration_ms=dur,
            request_payload=step_cfg.input_payload,
            response_payload=step_cfg.mock_response if status_str != "failed" else {"error": error_msg},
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
