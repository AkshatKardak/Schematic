from pydantic import BaseModel, Field
from typing import Optional, Union
from datetime import datetime


class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    visibility: Optional[str] = Field(default="private")


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    visibility: Optional[str] = None


class ProjectResponse(ProjectBase):
    id: Union[int, str]
    owner_id: Union[int, str]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    share_slug: Optional[str] = None

    model_config = {"from_attributes": True}


# Aliases — routers import ProjectOut
ProjectOut = ProjectResponse
