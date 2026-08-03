"""Stage CRUD + reorder service."""
from typing import List, Optional
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.stage import Stage
from app.schemas.stage import StageCreate, StageUpdate


async def list_stages(db: AsyncSession, scene_id: UUID) -> List[Stage]:
    result = await db.execute(
        select(Stage).where(Stage.scene_id == scene_id).order_by(Stage.order_index)
    )
    return result.scalars().all()


async def get_stage(db: AsyncSession, stage_id: UUID) -> Optional[Stage]:
    result = await db.execute(select(Stage).where(Stage.id == stage_id))
    return result.scalar_one_or_none()


async def create_stage(
    db: AsyncSession, scene_id: UUID, payload: StageCreate
) -> Stage:
    stage = Stage(
        scene_id=scene_id,
        order_index=payload.order_index,
        title=payload.title,
        description=payload.description,
        icon_asset_id=payload.icon_asset_id,
        media_asset_id=payload.media_asset_id,
        color=payload.color,
    )
    db.add(stage)
    await db.commit()
    await db.refresh(stage)
    return stage


async def update_stage(
    db: AsyncSession, stage: Stage, payload: StageUpdate
) -> Stage:
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(stage, field, value)
    await db.commit()
    await db.refresh(stage)
    return stage


async def delete_stage(db: AsyncSession, stage: Stage) -> None:
    await db.delete(stage)
    await db.commit()


async def reorder_stages(
    db: AsyncSession, scene_id: UUID, ordered_ids: List[UUID]
) -> List[Stage]:
    """Bulk update order_index for all stages in a scene."""
    result = await db.execute(
        select(Stage).where(Stage.scene_id == scene_id)
    )
    stages_by_id = {s.id: s for s in result.scalars().all()}
    for idx, stage_id in enumerate(ordered_ids):
        if stage_id in stages_by_id:
            stages_by_id[stage_id].order_index = idx
    await db.commit()
    return sorted(stages_by_id.values(), key=lambda s: s.order_index)
