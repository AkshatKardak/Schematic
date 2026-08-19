import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.deps import get_db, get_current_user
from app.core.auth_deps import get_scene_for_user, get_project_for_user
from app.models.user import User
from app.models.scene import Scene
from app.models.viewer_feedback import ViewerFeedback
from app.schemas.analytics import (
    AnalyticsEventCreate,
    BatchEventsCreate,
    AnalyticsSummaryResponse,
    AnalyticsFunnelResponse,
    ViewerFeedbackCreate,
    ViewerFeedbackResponse,
    RecommendationItem,
)
from app.services.analytics_service import (
    log_event,
    log_events_batch,
    record_viewer_feedback,
    get_scene_analytics,
    get_project_analytics_overview,
    get_project_analytics_funnel,
    get_project_analytics_recommendations,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/analytics/events", status_code=status.HTTP_202_ACCEPTED)
async def create_analytics_event(
    body: AnalyticsEventCreate,
    scene_id: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    if not scene_id:
        return {"status": "ignored"}
    await log_event(db, scene_id, body)
    return {"status": "accepted"}


@router.post("/analytics/events/batch", status_code=status.HTTP_202_ACCEPTED)
async def create_analytics_events_batch(
    body: BatchEventsCreate,
    scene_id: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
):
    if not scene_id or not body.events:
        return {"status": "ignored"}
    count = await log_events_batch(db, scene_id, body.events)
    return {"status": "accepted", "count": count}


@router.get("/scenes/{scene_id}/analytics", response_model=AnalyticsSummaryResponse)
async def get_analytics(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await get_scene_for_user(db, scene_id, current_user.id)
    summary = await get_scene_analytics(db, scene_id)
    return summary


@router.get("/projects/{project_id}/analytics/overview", response_model=AnalyticsSummaryResponse)
async def get_project_analytics_overview_endpoint(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await get_project_for_user(db, project_id, current_user.id)
    overview = await get_project_analytics_overview(db, project.id)
    return overview


@router.get("/projects/{project_id}/analytics/funnel", response_model=AnalyticsFunnelResponse)
async def get_project_analytics_funnel_endpoint(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await get_project_for_user(db, project_id, current_user.id)
    funnel = await get_project_analytics_funnel(db, project.id)
    return funnel


@router.get("/projects/{project_id}/analytics/stages")
async def get_project_analytics_stages(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await get_project_for_user(db, project_id, current_user.id)
    overview = await get_project_analytics_overview(db, project.id)
    return {"stages": overview.get("stage_dropoff", [])}


@router.get("/projects/{project_id}/analytics/engagement")
async def get_project_analytics_engagement(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await get_project_for_user(db, project_id, current_user.id)
    overview = await get_project_analytics_overview(db, project.id)
    return {
        "avg_session_duration_sec": overview.get("avg_session_duration_sec", 45.0),
        "completion_rate": overview.get("completion_rate", 0.0),
        "total_views": overview.get("total_views", 0),
    }


@router.get("/projects/{project_id}/analytics/feedback", response_model=list[ViewerFeedbackResponse])
async def get_project_analytics_feedback(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await get_project_for_user(db, project_id, current_user.id)
    res_scenes = await db.execute(select(Scene.id).where(Scene.project_id == project.id))
    scene_ids = [s for s in res_scenes.scalars().all()]
    if not scene_ids:
        return []

    res_fb = await db.execute(
        select(ViewerFeedback)
        .where(ViewerFeedback.scene_id.in_(scene_ids))
        .order_by(ViewerFeedback.created_at.desc())
    )
    return res_fb.scalars().all()


@router.get("/projects/{project_id}/analytics/insights", response_model=list[RecommendationItem])
async def get_project_analytics_insights(
    project_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await get_project_for_user(db, project_id, current_user.id)
    recs = await get_project_analytics_recommendations(db, project.id)
    return recs


@router.post("/public/scenes/{share_slug}/feedback", response_model=ViewerFeedbackResponse, status_code=status.HTTP_201_CREATED)
async def submit_public_viewer_feedback(
    share_slug: str,
    body: ViewerFeedbackCreate,
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(Scene).where(Scene.share_slug == share_slug, Scene.status == "published"))
    scene = res.scalar_one_or_none()
    if not scene:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Public scene not found.")

    feedback = await record_viewer_feedback(db, scene.id, body)
    return feedback
