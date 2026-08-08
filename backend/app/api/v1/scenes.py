import logging
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime, timezone
from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.scene import Scene
from app.schemas.scene import SceneCreate, SceneUpdate, SceneOut
from app.services.scene_config import validate_scene_config

logger = logging.getLogger(__name__)
router = APIRouter()


async def _get_project_for_user(project_id: str, user: User, db: AsyncSession) -> Project:
    result = await db.execute(select(Project).where(Project.id == project_id, Project.owner_id == user.id))
    project = result.scalar_one_or_none()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


async def _get_scene_for_user(scene_id: str, user: User, db: AsyncSession) -> Scene:
    result = await db.execute(
        select(Scene)
        .join(Project, Scene.project_id == Project.id)
        .where(Scene.id == scene_id, Project.owner_id == user.id)
    )
    scene = result.scalar_one_or_none()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")
    return scene


@router.get("/projects/{project_id}/scenes", response_model=list[SceneOut])
async def list_scenes(
    project_id: str,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _get_project_for_user(project_id, current_user, db)
    result = await db.execute(
        select(Scene).where(Scene.project_id == project_id).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.post("/projects/{project_id}/scenes", response_model=SceneOut, status_code=status.HTTP_201_CREATED)
async def create_scene(
    project_id: str,
    body: SceneCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    await _get_project_for_user(project_id, current_user, db)
    if body.config_json:
        error = validate_scene_config(body.config_json)
        if error:
            raise HTTPException(status_code=422, detail=error)
    scene = Scene(project_id=project_id, template_type=body.template_type, config_json=body.config_json)
    db.add(scene)
    await db.flush()
    await db.refresh(scene)
    return scene


@router.get("/scenes/{scene_id}", response_model=SceneOut)
async def get_scene(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return await _get_scene_for_user(scene_id, current_user, db)


@router.patch("/scenes/{scene_id}", response_model=SceneOut)
async def update_scene(
    scene_id: str,
    body: SceneUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    if body.config_json is not None:
        error = validate_scene_config(body.config_json)
        if error:
            raise HTTPException(status_code=422, detail=error)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(scene, field, value)
    scene.updated_at = datetime.now(timezone.utc)
    return scene


from app.schemas.scene import SceneCreate, SceneUpdate, SceneOut, PublishSceneRequest
from app.services.scene_config import validate_scene_config
from app.services.health_score import compute_health_score


@router.get("/scenes/{scene_id}/health")
async def get_scene_health(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    # compute health from DB stages or config_json stages
    stages = scene.stages
    if not stages and isinstance(scene.config_json, dict) and "stages" in scene.config_json:
        stages = scene.config_json["stages"]
    return compute_health_score(stages)


from app.services.publish_checklist import evaluate_publish_checklist


@router.get("/scenes/{scene_id}/publish-checklist")
async def get_publish_checklist(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    return evaluate_publish_checklist(scene)


@router.post("/scenes/{scene_id}/publish", response_model=SceneOut)
async def publish_scene(
    scene_id: str,
    body: PublishSceneRequest | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    checklist = evaluate_publish_checklist(scene)
    if not checklist["ready"]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"message": "Publish checklist requirements not met", "checklist": checklist},
        )
    scene.status = "published"
    if body and body.og_image_url:
        scene.og_image_url = body.og_image_url
    if not scene.share_slug:
        scene.share_slug = uuid.uuid4().hex[:12]
    scene.updated_at = datetime.now(timezone.utc)
    logger.info("published scene=%s slug=%s", scene.id, scene.share_slug)
    return scene




@router.delete("/scenes/{scene_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_scene(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    await db.delete(scene)
