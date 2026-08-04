from pydantic import BaseModel, Field
from typing import Optional
import uuid


class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    visibility: Optional[str] = Field(default="private", pattern="^(public|private)$")


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    visibility: Optional[str] = None


class ProjectResponse(ProjectBase):
    id: uuid.UUID
    owner_id: uuid.UUID
    created_at: Optional[str] = None
    updated_at: Optional[str] = None
    share_slug: Optional[str] = None

    model_config = {"from_attributes": True}


# Aliases — routers import ProjectOut
ProjectOut = ProjectResponse

