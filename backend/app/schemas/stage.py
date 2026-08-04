from pydantic import BaseModel
from typing import Optional


class StageCreate(BaseModel):
    title: str
    description: str = ""
    color: str = "#A67C3D"
    icon_asset_id: Optional[str] = None
    media_asset_id: Optional[str] = None
    narration_asset_id: Optional[str] = None
    presenter_notes: Optional[str] = ""
    order_index: int = 0


class StageUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    color: Optional[str] = None
    icon_asset_id: Optional[str] = None
    media_asset_id: Optional[str] = None
    narration_asset_id: Optional[str] = None
    presenter_notes: Optional[str] = None
    order_index: Optional[int] = None


class StageReorder(BaseModel):
    stage_ids: list[str]  # ordered list of stage IDs


class StageOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    scene_id: str
    order_index: int
    title: str
    description: str
    color: str
    icon_asset_id: Optional[str]
    media_asset_id: Optional[str]
    narration_asset_id: Optional[str] = None
    presenter_notes: Optional[str] = ""


class PublicStageOut(BaseModel):
    """EXCLUDES presenter_notes for public unauthenticated endpoints."""
    model_config = {"from_attributes": True}
    id: str
    scene_id: str
    order_index: int
    title: str
    description: str
    color: str
    icon_asset_id: Optional[str]
    media_asset_id: Optional[str]
    narration_asset_id: Optional[str] = None


# Aliases — keep both names usable
StageResponse = StageOut
StageReorderRequest = StageReorder

