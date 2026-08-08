import logging
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from slowapi import Limiter
from slowapi.util import get_remote_address
from app.core.deps import get_db
from app.models.scene import Scene
from app.models.analytics_event import AnalyticsEvent
from app.schemas.scene import PublicSceneOut
from app.schemas.analytics import EventCreate
import uuid

logger = logging.getLogger(__name__)
limiter = Limiter(key_func=get_remote_address)
router = APIRouter()


@router.get("/public/scenes/{share_slug}", response_model=PublicSceneOut)

@limiter.limit("60/minute")
async def get_public_scene(
    request: Request,
    share_slug: str,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Scene).where(Scene.share_slug == share_slug, Scene.status == "published"))
    scene = result.scalar_one_or_none()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    return scene


@router.post("/public/scenes/{share_slug}/events", status_code=202)
@limiter.limit("120/minute")
async def log_event(
    request: Request,
    share_slug: str,
    body: EventCreate,
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Scene).where(Scene.share_slug == share_slug, Scene.status == "published"))
    scene = result.scalar_one_or_none()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")

    session_id = body.session_id or str(uuid.uuid4())
    event = AnalyticsEvent(
        scene_id=scene.id,
        session_id=session_id,
        event_type=body.event_type,
        stage_index=body.stage_index,
    )
    db.add(event)
    await db.flush()
    return {"ok": True, "session_id": session_id}

