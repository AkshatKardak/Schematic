import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.scene import Scene
from app.models.analytics_event import AnalyticsEvent
from app.schemas.analytics import AnalyticsSummary, StageDropoff

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/scenes/{scene_id}/analytics", response_model=AnalyticsSummary)
async def get_analytics(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # verify ownership
    result = await db.execute(
        select(Scene).join(Project, Scene.project_id == Project.id)
        .where(Scene.id == scene_id, Project.owner_id == current_user.id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Scene not found")

    # view count (distinct sessions with event_type=view)
    views_q = await db.execute(
        select(func.count(func.distinct(AnalyticsEvent.session_id)))
        .where(AnalyticsEvent.scene_id == scene_id, AnalyticsEvent.event_type == "view")
    )
    view_count = views_q.scalar() or 0

    # scroll complete count
    complete_q = await db.execute(
        select(func.count(func.distinct(AnalyticsEvent.session_id)))
        .where(AnalyticsEvent.scene_id == scene_id, AnalyticsEvent.event_type == "scroll_complete")
    )
    complete_count = complete_q.scalar() or 0
    scroll_complete_rate = (complete_count / view_count) if view_count > 0 else 0.0

    # per-stage drop-off
    dropoff_q = await db.execute(
        select(AnalyticsEvent.stage_index, func.count(func.distinct(AnalyticsEvent.session_id)))
        .where(AnalyticsEvent.scene_id == scene_id, AnalyticsEvent.event_type == "stage_reached")
        .group_by(AnalyticsEvent.stage_index)
        .order_by(AnalyticsEvent.stage_index)
    )
    per_stage = [
        StageDropoff(stage_index=row[0] or 0, reached=row[1])
        for row in dropoff_q.all()
    ]

    return AnalyticsSummary(
        view_count=view_count,
        scroll_complete_rate=scroll_complete_rate,
        per_stage_dropoff=per_stage,
    )
