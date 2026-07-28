import logging
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.scene import Scene
from app.models.stage import Stage
from app.schemas.stage import StageCreate, StageUpdate, StageReorder, StageOut

logger = logging.getLogger(__name__)
router = APIRouter()


async def _get_scene_for_user(scene_id: str, user: User, db: AsyncSession) -> Scene:
    result = await db.execute(
        select(Scene).join(Project, Scene.project_id == Project.id)
        .where(Scene.id == scene_id, Project.owner_id == user.id)
    )
    scene = result.scalar_one_or_none()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    return scene


@router.get("/scenes/{scene_id}/stages", response_model=list[StageOut])
async def list_stages(
    scene_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _get_scene_for_user(scene_id, current_user, db)
    result = await db.execute(
        select(Stage).where(Stage.scene_id == scene_id).order_by(Stage.order_index).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.post("/scenes/{scene_id}/stages", response_model=StageOut, status_code=status.HTTP_201_CREATED)
async def create_stage(
    scene_id: str,
    body: StageCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _get_scene_for_user(scene_id, current_user, db)
    stage = Stage(scene_id=scene_id, **body.model_dump())
    db.add(stage)
    await db.flush()
    return stage


@router.patch("/stages/{stage_id}", response_model=StageOut)
async def update_stage(
    stage_id: str,
    body: StageUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Stage).join(Scene, Stage.scene_id == Scene.id)
        .join(Project, Scene.project_id == Project.id)
        .where(Stage.id == stage_id, Project.owner_id == current_user.id)
    )
    stage = result.scalar_one_or_none()
    if not stage:
        raise HTTPException(status_code=404, detail="Stage not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(stage, field, value)
    return stage


@router.delete("/stages/{stage_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_stage(
    stage_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Stage).join(Scene, Stage.scene_id == Scene.id)
        .join(Project, Scene.project_id == Project.id)
        .where(Stage.id == stage_id, Project.owner_id == current_user.id)
    )
    stage = result.scalar_one_or_none()
    if not stage:
        raise HTTPException(status_code=404, detail="Stage not found")
    await db.delete(stage)


@router.post("/scenes/{scene_id}/stages/reorder", response_model=list[StageOut])
async def reorder_stages(
    scene_id: str,
    body: StageReorder,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _get_scene_for_user(scene_id, current_user, db)
    result = await db.execute(select(Stage).where(Stage.scene_id == scene_id))
    stages_by_id = {s.id: s for s in result.scalars().all()}
    for i, stage_id in enumerate(body.stage_ids):
        if stage_id in stages_by_id:
            stages_by_id[stage_id].order_index = i
    return sorted(stages_by_id.values(), key=lambda s: s.order_index)
