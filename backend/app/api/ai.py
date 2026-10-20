import logging
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.limiter import limiter
from app.core.security import decode_access_token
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

from pydantic import BaseModel, Field
from typing import Any
from app.ml import analyze_architecture
from app.services.ai.copilot import answer_copilot_query

logger = logging.getLogger(__name__)
router = APIRouter()


def get_user_id_key(request: Request) -> str:
    """Extract authenticated user ID from Authorization header or request state for per-user rate limiting."""
    auth = request.headers.get("authorization")
    if auth and auth.startswith("Bearer "):
        token = auth.split(" ", 1)[1].strip()
        try:
            payload = decode_access_token(token)
            sub = payload.get("sub")
            if sub:
                return f"user:{sub}"
        except Exception:
            pass
    user = getattr(request.state, "user", None)
    if user and hasattr(user, "id"):
        return f"user:{user.id}"
    from slowapi.util import get_remote_address
    return get_remote_address(request)


class TopologyAnalysisRequest(BaseModel):
    stages: list[dict[str, Any]] = Field(default_factory=list)
    connections: list[dict[str, Any]] | None = None


class ArchitectureQueryRequest(BaseModel):
    query: str
    stages: list[dict[str, Any]] = Field(default_factory=list)
    connections: list[dict[str, Any]] | None = None


@router.post("/analyze-topology")
@limiter.limit("20/minute")
async def analyze_topology_endpoint(
    request: Request,
    body: TopologyAnalysisRequest,
    current_user: User = Depends(get_current_user),
):
    """Run graph-theoretic topological risk and anomaly audit on architecture stages."""
    return analyze_architecture(body.stages, body.connections)


@router.post("/query-copilot")
@limiter.limit("20/minute")
async def query_copilot_endpoint(
    request: Request,
    body: ArchitectureQueryRequest,
    current_user: User = Depends(get_current_user),
):
    """Conversational 3D Copilot: Answers questions, pinpoints nodes in 3D, and suggests architectural fixes."""
    return await answer_copilot_query(body.query, body.stages, body.connections)


@router.post("/generate-scene", response_model=GenerateSceneResponse)
@limiter.limit("5/minute", key_func=get_user_id_key)
async def generate_scene(
    request: Request,
    body: GenerateSceneRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Generate a 3D spatial scene graph configuration from a natural language prompt via Gemini."""
    from app.services.billing_service import check_quota, record_usage
    allowed, reason, meta = await check_quota(db, current_user.id, "ai_generations")
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail={"message": reason, "upgrade_required": True, "feature": "ai_generations", **meta},
        )

    scene_config = await generate_scene_from_prompt_gemini(body.prompt)
    await record_usage(db, current_user.id, "ai_generations", 1)
    return GenerateSceneResponse(scene_config=scene_config)


@router.post("/generations", response_model=AiGenerationResponse, status_code=status.HTTP_201_CREATED)
async def create_generation(
    body: AiGenerationCreate,
    background: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    from app.services.billing_service import check_quota, record_usage
    allowed, reason, meta = await check_quota(db, current_user.id, "ai_generations")
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail={"message": reason, "upgrade_required": True, "feature": "ai_generations", **meta},
        )

    project = await get_project_for_user(db, body.project_id, current_user.id)
    job = await create_ai_generation_job(
        db=db,
        project_id=project.id,
        user_id=current_user.id,
        input_type=body.input_type,
        input_payload=body.input_payload,
        options=body.options.model_dump(),
    )
    await record_usage(db, current_user.id, "ai_generations", 1)
    if background or body.options.run_in_background:
        from app.tasks.queue import enqueue_ai_generation_job
        await enqueue_ai_generation_job(job.id)
        job.status = "pending"
        await db.commit()
    else:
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
