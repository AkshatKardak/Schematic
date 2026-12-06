import logging
import uuid
from fastapi import APIRouter, Depends, HTTPException, status, Query, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from datetime import datetime, timezone
from app.core.deps import get_db, get_current_user
from app.core.limiter import limiter
from app.core.config import settings
from app.models.user import User
from app.models.project import Project
from app.models.scene import Scene
from app.models.stage import Stage
from app.models.scene_version import SceneVersion
from app.schemas.scene import (
    SceneCreate,
    SceneUpdate,
    SceneOut,
    PublishSceneRequest,
    SceneAssembleRequest,
    SuggestChipsRequest,
)
from app.services.scene_config import validate_scene_config
from app.services.health_score import compute_health_score
from app.services.publish_checklist import evaluate_publish_checklist
from app.services.graph_service import sync_scene_graph, scene_graph_to_analysis_inputs
from app.services.architecture.registry import assemble as assemble_architecture, suggest_chips_from_prompt
from app.ml import analyze_architecture

logger = logging.getLogger(__name__)
router = APIRouter()


async def _get_project_for_user(project_id: str, user: User, db: AsyncSession) -> Project:
    try:
        pid = int(project_id)
    except (ValueError, TypeError):
        raise HTTPException(status_code=404, detail="Project not found")
    result = await db.execute(select(Project).where(Project.id == pid, Project.owner_id == user.id))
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
    project = await _get_project_for_user(project_id, current_user, db)
    result = await db.execute(
        select(Scene).where(Scene.project_id == project.id).offset(skip).limit(limit)
    )
    return result.scalars().all()


@router.post("/projects/{project_id}/scenes", response_model=SceneOut, status_code=status.HTTP_201_CREATED)
async def create_scene(
    project_id: str,
    body: SceneCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await _get_project_for_user(project_id, current_user, db)
    if body.config_json:
        error = validate_scene_config(body.config_json)
        if error:
            raise HTTPException(status_code=422, detail=error)
    scene = Scene(
        project_id=project.id,
        title=body.title,
        template_type=body.template_type,
        config_json=body.config_json,
    )
    db.add(scene)
    await db.flush()

    if body.config_json:
        await sync_scene_graph(db, scene)
        version = SceneVersion(
            scene_id=scene.id,
            version_number=1,
            config_json_snapshot=body.config_json,
            change_summary="Initial scene creation",
            created_by=str(current_user.id),
        )
        db.add(version)
        await db.flush()

    await db.refresh(scene, attribute_names=["stages", "nodes", "edges"])
    return scene


@router.post("/scenes/suggest-chips")
async def suggest_chips_endpoint(
    body: SuggestChipsRequest,
    current_user: User = Depends(get_current_user),
):
    """Pre-select architecture wizard chips from an optional prompt without calling LLMs to invent topology."""
    return suggest_chips_from_prompt(body.prompt)


@router.post("/scenes/assemble", status_code=status.HTTP_201_CREATED)
@router.post("/projects/{project_id}/scenes/assemble", status_code=status.HTTP_201_CREATED)
async def assemble_scene_endpoint(
    body: SceneAssembleRequest,
    project_id: str | None = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Deterministically assemble a complete node/edge graph + stage presets from 3 skippable choices."""
    assembled = assemble_architecture(body.model_dump(exclude={"project_id"}))

    target_pid = project_id if project_id is not None else body.project_id
    if target_pid is not None:
        project = await _get_project_for_user(str(target_pid), current_user, db)
    else:
        project = Project(owner_id=current_user.id, name=assembled["title"])
        db.add(project)
        await db.flush()

    scene = Scene(
        project_id=project.id,
        title=assembled["title"],
        template_type=assembled["template_type"],
        config_json=assembled["config_json"],
        status="draft",
    )
    db.add(scene)
    await db.flush()

    for idx, stg in enumerate(assembled["stages"]):
        stage = Stage(
            scene_id=scene.id,
            order_index=idx,
            title=stg["title"],
            description=stg.get("description", ""),
            color=stg.get("color", "#A67C3D"),
            focus_node_ids=stg.get("focus_node_ids", []),
            focus_edge_ids=stg.get("focus_edge_ids", []),
        )
        db.add(stage)
    await db.flush()

    await sync_scene_graph(
        db,
        scene,
        explicit_nodes=assembled["nodes"],
        explicit_edges=assembled["edges"],
    )

    version = SceneVersion(
        scene_id=scene.id,
        version_number=1,
        config_json_snapshot=assembled["config_json"],
        change_summary="Assembled deterministically via guided builder",
        created_by=str(current_user.id),
    )
    db.add(version)
    await db.flush()

    await db.refresh(scene, attribute_names=["stages", "nodes", "edges"])
    return {
        "scene": SceneOut.model_validate(scene).model_dump(),
        "defaults_applied": assembled["defaults_applied"],
    }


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
    config_changed = body.config_json is not None
    if config_changed:
        error = validate_scene_config(body.config_json)
        if error:
            raise HTTPException(status_code=422, detail=error)
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(scene, field, value)
    scene.updated_at = datetime.now(timezone.utc)

    if config_changed and scene.config_json:
        if isinstance(scene.config_json, dict) and "stages" in scene.config_json:
            cfg_stages = scene.config_json.get("stages") or []
            res_existing = await db.execute(
                select(Stage).where(Stage.scene_id == scene.id).order_by(Stage.order_index)
            )
            existing_stages = res_existing.scalars().all()
            existing_by_id = {str(s.id): s for s in existing_stages}
            retained_ids: set[str] = set()

            for idx, raw_stg in enumerate(cfg_stages):
                if not isinstance(raw_stg, dict):
                    continue
                raw_id = str(raw_stg.get("id") or "").strip()
                if raw_id and raw_id in existing_by_id:
                    stg_obj = existing_by_id[raw_id]
                elif not raw_id and idx < len(existing_stages) and str(existing_stages[idx].id) not in retained_ids:
                    stg_obj = existing_stages[idx]
                else:
                    stg_obj = Stage(
                        id=raw_id or str(uuid.uuid4()),
                        scene_id=scene.id,
                        order_index=idx,
                        title=str(raw_stg.get("title") or f"Stage {idx + 1}"),
                    )
                    db.add(stg_obj)
                retained_ids.add(str(stg_obj.id))
                stg_obj.order_index = idx
                stg_obj.title = str(raw_stg.get("title") or f"Stage {idx + 1}")
                stg_obj.description = str(raw_stg.get("description") or "")
                stg_obj.color = str(raw_stg.get("color") or "#4CB8C4")
                stg_obj.presenter_notes = raw_stg.get("presenter_notes")
                stg_obj.narration_asset_id = raw_stg.get("narration_asset_id")
                raw_stg["id"] = str(stg_obj.id)

            for old_stg in existing_stages:
                if str(old_stg.id) not in retained_ids:
                    await db.delete(old_stg)
            await db.flush()

        await sync_scene_graph(db, scene)
        max_ver_q = await db.execute(
            select(func.max(SceneVersion.version_number)).where(SceneVersion.scene_id == scene_id)
        )
        max_ver = max_ver_q.scalar() or 0
        version = SceneVersion(
            scene_id=scene.id,
            version_number=max_ver + 1,
            config_json_snapshot=scene.config_json,
            change_summary=f"Update version {max_ver + 1}",
            created_by=str(current_user.id),
        )
        db.add(version)
        await db.flush()

    await db.refresh(scene, attribute_names=["stages", "nodes", "edges"])
    return scene


@router.get("/scenes/{scene_id}/publish-checklist")
async def get_publish_checklist(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    return evaluate_publish_checklist(scene)


@router.get("/scenes/{scene_id}/health")
async def get_scene_health(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    stages = []
    if isinstance(scene.config_json, dict) and "stages" in scene.config_json:
        stages = scene.config_json.get("stages", [])
    elif scene.stages:
        stages = scene.stages
    node_dicts, edge_dicts = scene_graph_to_analysis_inputs(scene)
    has_graph_nodes = bool(scene.nodes) or any(
        isinstance(n, dict) and ("node_type" in n or "redundancy" in n)
        for n in node_dicts
    )
    if has_graph_nodes:
        return compute_health_score(stages, nodes=node_dicts, edges=edge_dicts)
    return compute_health_score(stages)


@router.get("/scenes/{scene_id}/spofs")
async def get_scene_spofs(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Exact deterministic graph SPOF analysis reading first-class nodes & edges."""
    scene = await _get_scene_for_user(scene_id, current_user, db)
    node_dicts, edge_dicts = scene_graph_to_analysis_inputs(scene)
    analysis = analyze_architecture([], connections=edge_dicts, nodes=node_dicts)
    return {
        "scene_id": scene.id,
        "method": "exact_graph_analysis",
        "spofs": analysis["spof_nodes"],
        "dominator_tree": analysis["dominator_tree"],
        "min_cut": analysis["min_cut"],
        "reliability_score": analysis["reliability_score"],
        "node_count": analysis["node_count"],
        "edge_count": analysis["edge_count"],
    }


@router.post("/scenes/{scene_id}/publish", response_model=SceneOut)
@limiter.limit("10/minute")
async def publish_scene(
    request: Request,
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
    elif not scene.og_image_url:
        # Non-blocking automatic OG preview generation
        try:
            from app.services.og_image import generate_and_save_og_image
            scene_data = scene.config_json or {}
            og_url = await generate_and_save_og_image(scene_data, scene.id)
            if og_url:
                scene.og_image_url = og_url
        except Exception as exc:
            logger.warning("Non-blocking OG image generation failed for scene %s: %s", scene.id, exc)

    if not scene.share_slug:
        scene.share_slug = uuid.uuid4().hex[:12]
    scene.updated_at = datetime.now(timezone.utc)
    logger.info("published scene=%s slug=%s", scene.id, scene.share_slug)

    # Non-blocking transactional email notification to scene creator
    if current_user and getattr(current_user, "email", None):
        try:
            from app.services.email_service import send_publish_notification
            public_url = f"{settings.FRONTEND_URL}/p/{scene.share_slug}"
            user_name = getattr(current_user, "full_name", "") or current_user.email.split("@")[0]
            send_publish_notification(
                to_email=current_user.email,
                user_name=user_name,
                scene_title=scene.title,
                public_url=public_url,
                og_image_url=scene.og_image_url,
            )
        except Exception as exc:
            logger.warning("Non-blocking publish email dispatch failed: %s", exc)

    return scene


@router.delete("/scenes/{scene_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_scene(
    scene_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    scene = await _get_scene_for_user(scene_id, current_user, db)
    await db.delete(scene)
