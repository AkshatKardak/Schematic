import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import Any, Optional

from app.core.deps import get_db, get_current_user
from app.core.auth_deps import get_scene_for_user, get_version_for_user
from app.models.user import User
from app.models.scene import Scene
from app.models.scene_version import SceneVersion
from app.services.version_diff import compute_version_diff, restore_version_as_new_draft

logger = logging.getLogger(__name__)
router = APIRouter()


class VersionOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    scene_id: str
    version_number: int
    change_summary: str
    config_json_snapshot: dict[str, Any]
    created_by: Optional[str]
    created_at: datetime


@router.get("/scenes/{scene_id}/versions", response_model=list[VersionOut])
async def list_versions(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene, _ = await get_scene_for_user(db, scene_id, current_user.id)
    result = await db.execute(
        select(SceneVersion).where(SceneVersion.scene_id == scene.id).order_by(SceneVersion.version_number.desc())
    )
    return result.scalars().all()


@router.get("/versions/compare")
async def compare_versions(
    from_id: str = Query(...),
    to_id: str = Query(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    v_from, scene1, _ = await get_version_for_user(db, from_id, current_user.id)
    v_to, scene2, _ = await get_version_for_user(db, to_id, current_user.id)

    if scene1.id != scene2.id:
        raise HTTPException(status_code=400, detail="Cannot compare versions across different scenes.")

    diff = compute_version_diff(v_from.config_json_snapshot, v_to.config_json_snapshot)
    return {
        "from_version": v_from,
        "to_version": v_to,
        "diff": diff,
    }


@router.get("/versions/{version_id}", response_model=VersionOut)
async def get_version(
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version, _, _ = await get_version_for_user(db, version_id, current_user.id)
    return version


@router.get("/versions/{version_id}/preview")
async def preview_version(
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version, scene, _ = await get_version_for_user(db, version_id, current_user.id)
    diff = compute_version_diff(version.config_json_snapshot, scene.config_json)
    return {
        "version": version,
        "config_json_snapshot": version.config_json_snapshot,
        "diff_from_current_draft": diff,
    }


@router.post("/versions/{version_id}/restore", response_model=VersionOut)
async def restore_version(
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version, scene, _ = await get_version_for_user(db, version_id, current_user.id)
    scene, new_version = await restore_version_as_new_draft(
        db, scene, version, user_email=current_user.email
    )
    return new_version


@router.post("/versions/{version_id}/publish", response_model=VersionOut)
async def publish_version(
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version, scene, _ = await get_version_for_user(db, version_id, current_user.id)
    scene.status = "published"
    scene.updated_at = datetime.now(timezone.utc)
    await db.flush()
    return version


@router.post("/versions/{version_id}/archive", response_model=VersionOut)
async def archive_version(
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version, scene, _ = await get_version_for_user(db, version_id, current_user.id)
    scene.status = "archived"
    scene.updated_at = datetime.now(timezone.utc)
    await db.flush()
    return version


@router.get("/scenes/{scene_id}/versions/{version_id}")
async def get_version_details(
    scene_id: str,
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene, _ = await get_scene_for_user(db, scene_id, current_user.id)
    version, _, _ = await get_version_for_user(db, version_id, current_user.id)
    diff = compute_version_diff(version.config_json_snapshot, scene.config_json)
    return {
        "version": version,
        "diff_from_current": diff,
    }


@router.post("/scenes/{scene_id}/versions/{version_id}/rollback", response_model=VersionOut)
async def rollback_to_version(
    scene_id: str,
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    version, scene, _ = await get_version_for_user(db, version_id, current_user.id)
    scene, new_version = await restore_version_as_new_draft(
        db, scene, version, user_email=current_user.email
    )
    return new_version
