import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.deps import get_db, get_current_user
from app.core.auth_deps import get_scene_for_user, get_simulation_for_user
from app.models.user import User
from app.models.simulation import SimulationDefinition, SimulationRun, SimulationEvent
from app.schemas.simulation import (
    SimulationCreate,
    SimulationResponse,
    SimulationRunResponse,
    SimulationEventResponse,
)
from app.services.simulation_service import (
    get_or_create_default_simulation,
    execute_simulation_run,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/scenes/{scene_id}/simulations", response_model=SimulationResponse, status_code=status.HTTP_201_CREATED)
async def create_or_update_simulation(
    scene_id: str,
    body: SimulationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene, _ = await get_scene_for_user(db, scene_id, current_user.id)
    sim = await get_or_create_default_simulation(db, scene)

    sim.name = body.name
    if body.description:
        sim.description = body.description
    sim.flow_type = body.flow_type
    if body.steps_config:
        sim.steps_config = [s.model_dump() for s in body.steps_config]

    await db.flush()
    return sim


@router.get("/simulations/{simulation_id}", response_model=SimulationResponse)
async def get_simulation(
    simulation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sim, _, _ = await get_simulation_for_user(db, simulation_id, current_user.id)
    return sim


@router.post("/simulations/{simulation_id}/run", response_model=SimulationRunResponse)
async def run_simulation(
    simulation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sim, _, _ = await get_simulation_for_user(db, simulation_id, current_user.id)
    run = await execute_simulation_run(db, sim, current_user.id)
    return run


@router.post("/simulations/{simulation_id}/cancel", response_model=SimulationResponse)
async def cancel_simulation(
    simulation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sim, _, _ = await get_simulation_for_user(db, simulation_id, current_user.id)
    return sim


@router.get("/simulations/{simulation_id}/events", response_model=list[SimulationEventResponse])
async def get_simulation_events(
    simulation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sim, _, _ = await get_simulation_for_user(db, simulation_id, current_user.id)
    res_run = await db.execute(
        select(SimulationRun)
        .where(SimulationRun.simulation_definition_id == sim.id)
        .order_by(SimulationRun.started_at.desc())
    )
    latest_run = res_run.scalars().first()
    if not latest_run:
        return []

    res_events = await db.execute(
        select(SimulationEvent)
        .where(SimulationEvent.run_id == latest_run.id)
        .order_by(SimulationEvent.step_index)
    )
    return res_events.scalars().all()


@router.get("/simulations/{simulation_id}/results", response_model=SimulationRunResponse)
async def get_simulation_results(
    simulation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sim, _, _ = await get_simulation_for_user(db, simulation_id, current_user.id)

    res_run = await db.execute(
        select(SimulationRun)
        .where(SimulationRun.simulation_definition_id == sim.id)
        .options(selectinload(SimulationRun.events))
        .order_by(SimulationRun.started_at.desc())
    )
    latest_run = res_run.scalars().first()
    if not latest_run:
        # Create a fresh run on the fly if none exists
        latest_run = await execute_simulation_run(db, sim, current_user.id)
    return latest_run
