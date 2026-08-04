import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.scene import Scene
from app.services.markdown_import import parse_markdown_to_scene
from app.services.scene_config import validate_scene_config
from pydantic import BaseModel
from datetime import datetime, timezone

logger = logging.getLogger(__name__)
router = APIRouter()


from pydantic import BaseModel, Field, field_validator


class MarkdownImportRequest(BaseModel):
    content: str = Field(..., max_length=1_000_000)  # max 1MB text input

    @field_validator("content")
    @classmethod
    def validate_content(cls, v: str) -> str:
        if "\x00" in v:
            raise ValueError("Null bytes are not allowed in markdown input")
        return v



@router.post("/scenes/{scene_id}/import-markdown")
async def import_markdown(
    scene_id: str,
    body: MarkdownImportRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Scene).join(Project, Scene.project_id == Project.id)
        .where(Scene.id == scene_id, Project.owner_id == current_user.id)
    )
    scene = result.scalar_one_or_none()
    if not scene:
        raise HTTPException(status_code=404, detail="Scene not found")

    parse_result = parse_markdown_to_scene(body.content)
    if parse_result["errors"]:
        raise HTTPException(status_code=422, detail={"errors": parse_result["errors"]})

    config = parse_result["config"]
    validation_error = validate_scene_config(config)
    if validation_error:
        raise HTTPException(status_code=422, detail=validation_error)

from app.services.markdown_import import parse_markdown_to_scene, generate_draft_from_docs


@router.post("/markdown/suggest-stages")
async def suggest_stages_from_docs(
    body: MarkdownImportRequest,
    current_user: User = Depends(get_current_user),
):
    suggestions = generate_draft_from_docs(body.content)
    return {"suggestions": suggestions}

