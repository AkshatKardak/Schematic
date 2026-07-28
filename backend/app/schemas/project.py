from pydantic import BaseModel
from datetime import datetime
from typing import Optional

class ProjectCreate(BaseModel):
    name: str
    description: str = ""
    visibility: str = "private"

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    visibility: Optional[str] = None

class ProjectOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    owner_id: str
    name: str
    description: str
    visibility: str
    created_at: datetime
    updated_at: datetime
