import logging
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.deps import get_db
from app.core.limiter import limiter
from app.models.scene import Scene
from app.models.analytics_event import AnalyticsEvent
from app.schemas.scene import PublicSceneOut
from app.schemas.analytics import EventCreate
import uuid

logger = logging.getLogger(__name__)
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
    event_type_val = body.event_type.value if hasattr(body.event_type, "value") else str(body.event_type)
    event = AnalyticsEvent(
        scene_id=scene.id,
        session_id=session_id,
        event_type=event_type_val,
        stage_index=body.stage_index,
    )
    db.add(event)
    await db.flush()
    return {"ok": True, "session_id": session_id}


@router.get("/public/og-image/{filename}")
@limiter.limit("120/minute")
async def get_public_og_image(request: Request, filename: str):
    """Public endpoint serving generated Open Graph preview PNG images."""
    from fastapi.responses import FileResponse
    from app.services.asset_service import get_upload_path

    if not filename.endswith(".png"):
        raise HTTPException(status_code=400, detail="Only PNG format supported for OG preview")

    path = get_upload_path(filename)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Preview image not found")

    return FileResponse(path, media_type="image/png")


@router.get("/public/scenes/{share_slug}/stages/{stage_index}/audio")
@limiter.limit("120/minute")
async def get_public_stage_narration(
    request: Request,
    share_slug: str,
    stage_index: int,
    db: AsyncSession = Depends(get_db),
):
    """Stream confirmed narration audio for a stage in a published scene."""
    from fastapi.responses import FileResponse
    from app.services.asset_service import get_upload_path
    from app.models.stage import Stage
    from app.models.asset import Asset

    result = await db.execute(select(Scene).where(Scene.share_slug == share_slug, Scene.status == "published"))
    scene = result.scalar_one_or_none()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")

    stages_result = await db.execute(
        select(Stage).where(Stage.scene_id == scene.id).order_by(Stage.order_index)
    )
    stages = stages_result.scalars().all()
    if stage_index < 0 or stage_index >= len(stages):
        raise HTTPException(status_code=404, detail="Stage not found")

    stage = stages[stage_index]
    if not stage.narration_asset_id:
        raise HTTPException(status_code=404, detail="No narration audio attached to this stage")

    asset_result = await db.execute(select(Asset).where(Asset.id == stage.narration_asset_id))
    asset = asset_result.scalar_one_or_none()
    if not asset or not asset.confirmed or not asset.s3_key:
        raise HTTPException(status_code=404, detail="Narration audio asset not found or unconfirmed")

    path = get_upload_path(asset.s3_key)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Audio file not found on disk")

    return FileResponse(path, media_type="audio/mpeg")


