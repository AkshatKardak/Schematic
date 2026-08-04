import logging
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.scene import Scene
from app.models.scene_version import SceneVersion
from app.services.version_diff import compute_version_diff
from pydantic import BaseModel
from typing import Any, Optional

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


async def _get_scene_for_user(scene_id: str, user: User, db: AsyncSession) -> Scene:
    result = await db.execute(
        select(Scene).join(Project, Scene.project_id == Project.id)
        .where(Scene.id == scene_id, Project.owner_id == user.id)
    )
    scene = result.scalar_one_or_none()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    return scene


@router.get("/scenes/{scene_id}/versions", response_model=list[VersionOut])
async def list_versions(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _get_scene_for_user(scene_id, current_user, db)
    result = await db.execute(
        select(SceneVersion).where(SceneVersion.scene_id == scene_id).order_by(SceneVersion.version_number.desc())
    )
    return result.scalars().all()


@router.get("/scenes/{scene_id}/versions/{version_id}")
async def get_version_details(
    scene_id: str,
    version_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    result = await db.execute(
        select(SceneVersion).where(SceneVersion.id == version_id, SceneVersion.scene_id == scene_id)
    )
    version = result.scalar_one_or_none()
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")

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
    scene = await _get_scene_for_user(scene_id, current_user, db)
    result = await db.execute(
        select(SceneVersion).where(SceneVersion.id == version_id, SceneVersion.scene_id == scene_id)
    )
    target_version = result.scalar_one_or_none()
    if not target_version:
        raise HTTPException(status_code=404, detail="Version not found")

    # Get max version number to append new rollback version
    max_ver_q = await db.execute(
        select(func.max(SceneVersion.version_number)).where(SceneVersion.scene_id == scene_id)
    )
    max_ver = max_ver_q.scalar() or 0
    new_version_num = max_ver + 1

    # Restore config to scene
    scene.config_json = target_version.config_json_snapshot
    scene.updated_at = datetime.now(timezone.utc)

    # Create new snapshot documenting rollback action (never overwrite history!)
    new_version = SceneVersion(
        scene_id=scene_id,
        version_number=new_version_num,
        config_json_snapshot=target_version.config_json_snapshot,
        change_summary=f"Rollback to version v{target_version.version_number}",
        created_by=current_user.id,
    )
    db.add(new_version)
    await db.flush()

    logger.info("rolled back scene=%s to version v%d, created version v%d", scene.id, target_version.version_number, new_version_num)
    return new_version
