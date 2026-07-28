from pydantic import BaseModel
from typing import Optional, Any
from datetime import datetime
from app.schemas.stage import StageOut

class SceneCreate(BaseModel):
    template_type: str = "linear_pipeline"
    config_json: dict[str, Any] = {}

class SceneUpdate(BaseModel):
    template_type: Optional[str] = None
    config_json: Optional[dict[str, Any]] = None
    status: Optional[str] = None

class SceneOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    project_id: str
    template_type: str
    config_json: dict[str, Any]
    status: str
    share_slug: Optional[str]
    created_at: datetime
    updated_at: datetime
    stages: list[StageOut] = []
