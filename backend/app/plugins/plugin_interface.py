from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class PluginManifest(BaseModel):
    name: str = Field(..., min_length=2, max_length=64)
    plugin_id: str = Field(..., min_length=2, max_length=64)
    version: str = "1.0.0"
    description: str = ""
    author: Optional[str] = "Community"
    node_types: List[str] = Field(default_factory=list)
    api_endpoints: List[str] = Field(default_factory=list)
    ui_components: List[str] = Field(default_factory=list)
    enabled: bool = True
    icon: Optional[str] = "box"
    accent_color: Optional[str] = "#4CB8C4"
