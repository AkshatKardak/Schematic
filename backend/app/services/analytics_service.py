"""Analytics service — event ingestion and aggregated reporting."""
from typing import Any, Dict, Optional
from uuid import UUID

from sqlalchemy import select, func, distinct
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.analytics_event import AnalyticsEvent, EventType
from app.schemas.analytics import AnalyticsEventCreate


async def log_event(
    db: AsyncSession, scene_id: UUID, payload: AnalyticsEventCreate
) -> AnalyticsEvent:
    event = AnalyticsEvent(
        scene_id=scene_id,
        session_id=payload.session_id,
        event_type=payload.event_type,
        stage_index=payload.stage_index,
    )
    db.add(event)
    await db.commit()
    await db.refresh(event)
    return event


async def get_scene_analytics(
    db: AsyncSession, scene_id: UUID
) -> Dict[str, Any]:
    """
    Returns:
      - total_views: unique session_ids with a 'view' event
      - scroll_completion_rate: % of view sessions that also have 'scroll_complete'
      - stage_dropoff: list of {stage_index, reach_count} sorted by order
    """
    # Total unique views
    view_q = await db.execute(
        select(func.count(distinct(AnalyticsEvent.session_id))).where(
            AnalyticsEvent.scene_id == scene_id,
            AnalyticsEvent.event_type == EventType.view,
        )
    )
    total_views = view_q.scalar_one() or 0

    # Scroll completions
    complete_q = await db.execute(
        select(func.count(distinct(AnalyticsEvent.session_id))).where(
            AnalyticsEvent.scene_id == scene_id,
            AnalyticsEvent.event_type == EventType.scroll_complete,
        )
    )
    completions = complete_q.scalar_one() or 0
    scroll_completion_rate = (
        round(completions / total_views * 100, 1) if total_views > 0 else 0.0
    )

    # Per-stage reach counts
    dropoff_q = await db.execute(
        select(
            AnalyticsEvent.stage_index,
            func.count(distinct(AnalyticsEvent.session_id)).label("reach_count"),
        )
        .where(
            AnalyticsEvent.scene_id == scene_id,
            AnalyticsEvent.event_type == EventType.stage_reached,
            AnalyticsEvent.stage_index.is_not(None),
        )
        .group_by(AnalyticsEvent.stage_index)
        .order_by(AnalyticsEvent.stage_index)
    )
    stage_dropoff = [
        {"stage_index": row.stage_index, "reach_count": row.reach_count}
        for row in dropoff_q.all()
    ]

    return {
        "total_views": total_views,
        "scroll_completion_rate": scroll_completion_rate,
        "completions": completions,
        "stage_dropoff": stage_dropoff,
    }
