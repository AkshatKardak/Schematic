import logging
from typing import Dict, Any, List, Optional, Protocol
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.scene import Scene
from app.models.stage import Stage
from app.models.simulation import SimulationDefinition, SimulationRun, SimulationEvent
from app.schemas.simulation import SimulationStepConfig, SimulationMode

logger = logging.getLogger(__name__)


class TraceReplayEngine(Protocol):
    """Interface for replaying real OpenTelemetry, HAR, or Postman traces."""

    async def replay_trace(
        self, trace_payload: Dict[str, Any], trace_format: str = "opentelemetry"
    ) -> List[Dict[str, Any]]:
        ...


class OpenTelemetryReplayEngine:
    """Stub engine for OpenTelemetry / HAR trace replay."""

    async def replay_trace(
        self, trace_payload: Dict[str, Any], trace_format: str = "opentelemetry"
    ) -> List[Dict[str, Any]]:
        raise NotImplementedError(
            f"Trace replay for format '{trace_format}' is an interface stub scheduled for a future phase."
        )


async def execute_trace_replay(
    trace_payload: Dict[str, Any], trace_format: str = "opentelemetry"
) -> List[Dict[str, Any]]:
    """Replays real OpenTelemetry / HAR / Postman traces. Interface stub."""
    engine = OpenTelemetryReplayEngine()
    return await engine.replay_trace(trace_payload, trace_format=trace_format)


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
                "path": "/api/v1/health",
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
        await execute_trace_replay(trace_payload or {})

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
