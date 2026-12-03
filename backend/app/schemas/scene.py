from pydantic import BaseModel, Field
from typing import Optional, Any
from datetime import datetime
from app.schemas.stage import StageOut, PublicStageOut


class NodeOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    scene_id: str
    label: str
    node_type: str = "service"
    position_hint: Optional[dict[str, Any]] = None
    redundancy: int = 1
    is_public: bool = False
    has_auth: bool = True
    meta: dict[str, Any] = Field(default_factory=dict)


class EdgeOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    scene_id: str
    from_node_id: str
    to_node_id: str
    protocol: str = "HTTPS"
    latency_ms: int = 20
    label: Optional[str] = None


class SceneAssembleRequest(BaseModel):
    project_id: Optional[int | str] = None
    title: Optional[str] = None
    building: Optional[str] = None
    audience: Optional[str] = None
    capabilities: Optional[list[str]] = None
    advanced_overrides: Optional[dict[str, Any]] = None


class SuggestChipsRequest(BaseModel):
    prompt: str = ""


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
    nodes: list[NodeOut] = []
    edges: list[EdgeOut] = []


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
    nodes: list[NodeOut] = []
    edges: list[EdgeOut] = []


# Aliases — __init__.py and routers import these names
SceneResponse = SceneOut
