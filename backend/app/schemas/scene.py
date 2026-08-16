from pydantic import BaseModel
from typing import Optional, Any
from datetime import datetime
from app.schemas.stage import StageOut, PublicStageOut


class SceneCreate(BaseModel):
    title: Optional[str] = None
    template_type: str = "linear_pipeline"
    config_json: dict[str, Any] = {}


class SceneUpdate(BaseModel):
    title: Optional[str] = None
    template_type: Optional[str] = None
    config_json: Optional[dict[str, Any]] = None
    status: Optional[str] = None


class SceneConfigSchema(BaseModel):
    """Validates the shape of config_json stored on a Scene."""
    template: str
    stages: list[dict[str, Any]] = []
    theme: Optional[dict[str, Any]] = None


class PublishSceneRequest(BaseModel):
    og_image_url: Optional[str] = None


class SceneOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    project_id: int | str
    title: Optional[str] = None
    template_type: str
    config_json: dict[str, Any]
    status: str
    share_slug: Optional[str]
    og_image_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    stages: list[StageOut] = []


class PublicSceneOut(BaseModel):
    """Public viewer response schema — guarantees presenter_notes are omitted."""
    model_config = {"from_attributes": True}
    id: str
    project_id: int | str
    title: Optional[str] = None
    template_type: str
    config_json: dict[str, Any]
    status: str
    share_slug: Optional[str]
    og_image_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    stages: list[PublicStageOut] = []


# Aliases — __init__.py and routers import these names
SceneResponse = SceneOut
