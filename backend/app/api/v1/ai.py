import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.deps import get_db, get_current_user
from app.core.auth_deps import get_project_for_user, get_generation_for_user
from app.models.user import User
from app.models.ai_generation import AiGenerationJob
from app.schemas.ai_generation import (
    AiGenerationCreate,
    AiGenerationResponse,
    AiGenerationApplyRequest,
    AiIntermediateRepresentation,
)
from app.schemas.scene import SceneOut
from app.services.ai_service import (
    create_ai_generation_job,
    run_ai_generation_job,
    apply_ai_generation_to_project,
)

from app.services.ai_scene_generation import (
    GenerateSceneRequest,
    GenerateSceneResponse,
    generate_scene_from_prompt_gemini,
)

logger = logging.getLogger(__name__)
router = APIRouter()


@router.post("/generate-scene", response_model=GenerateSceneResponse)
async def generate_scene(body: GenerateSceneRequest):
    """Generate a 3D spatial scene graph configuration from a natural language prompt via Gemini."""
    scene_config = await generate_scene_from_prompt_gemini(body.prompt)
    return GenerateSceneResponse(scene_config=scene_config)


@router.post("/generations", response_model=AiGenerationResponse, status_code=status.HTTP_201_CREATED)
async def create_generation(
    body: AiGenerationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    project = await get_project_for_user(db, body.project_id, current_user.id)
    job = await create_ai_generation_job(
        db=db,
        project_id=project.id,
        user_id=current_user.id,
        input_type=body.input_type,
        input_payload=body.input_payload,
        options=body.options.model_dump(),
    )
    # Execute generation synchronously/deterministically
    job = await run_ai_generation_job(db, job)
    return job


@router.get("/generations/{generation_id}", response_model=AiGenerationResponse)
async def get_generation(
    generation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job, _ = await get_generation_for_user(db, generation_id, current_user.id)
    return job


@router.post("/generations/{generation_id}/cancel", response_model=AiGenerationResponse)
async def cancel_generation(
    generation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job, _ = await get_generation_for_user(db, generation_id, current_user.id)
    if job.status == "running" or job.status == "pending":
        job.status = "cancelled"
        await db.flush()
    return job


@router.post("/generations/{generation_id}/retry", response_model=AiGenerationResponse)
async def retry_generation(
    generation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job, _ = await get_generation_for_user(db, generation_id, current_user.id)
    job = await run_ai_generation_job(db, job)
    return job


@router.get("/generations/{generation_id}/preview", response_model=AiIntermediateRepresentation)
async def preview_generation(
    generation_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job, _ = await get_generation_for_user(db, generation_id, current_user.id)
    if not job.result_json:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Generation result is not yet available."
        )
    return AiIntermediateRepresentation.model_validate(job.result_json)


@router.post("/generations/{generation_id}/apply", response_model=SceneOut)
async def apply_generation(
    generation_id: str,
    body: AiGenerationApplyRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    job, _ = await get_generation_for_user(db, generation_id, current_user.id)
    try:
        scene = await apply_ai_generation_to_project(
            db=db,
            job=job,
            target_scene_id=body.target_scene_id,
            mode=body.mode,
        )
        return scene
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
