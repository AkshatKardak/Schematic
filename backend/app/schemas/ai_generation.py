from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field, model_validator


class AiSourceReferenceSchema(BaseModel):
    id: Optional[str] = None
    generation_job_id: Optional[str] = None
    scene_id: Optional[str] = None
    stage_id: Optional[str] = None
    source_type: str = "file"
    uri: str
    commit_sha: Optional[str] = None
    line_start: Optional[int] = None
    line_end: Optional[int] = None
    snippet: Optional[str] = None
    confidence: float = 1.0
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class StageNodeSchema(BaseModel):
    id: str
    label: str
    type: str = "service"  # client | gateway | service | database | queue | cache | external
    description: Optional[str] = None


class StageConnectionSchema(BaseModel):
    from_node: str
    to_node: str
    protocol: Optional[str] = "HTTP"
    label: Optional[str] = None


class AiStageIntermediate(BaseModel):
    title: str
    type: str = "service"
    description: str = ""
    nodes: List[StageNodeSchema] = Field(default_factory=list)
    connections: List[StageConnectionSchema] = Field(default_factory=list)
    source_references: List[AiSourceReferenceSchema] = Field(default_factory=list)


class AiSceneIntermediate(BaseModel):
    title: str
    stages: List[AiStageIntermediate] = Field(default_factory=list)


class AiIntermediateRepresentation(BaseModel):
    title: str
    description: str = ""
    scenes: List[AiSceneIntermediate] = Field(default_factory=list)
    assumptions: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)
    confidence_score: float = 0.9


class AiGenerationOptions(BaseModel):
    visual_style: str = "modern_dark"  # modern_dark | tech_clean | vibrant | blueprint
    detail_level: str = "standard"     # high_level | standard | deep_dive
    target_audience: str = "engineering" # engineering | executive | product | customer
    flow_type: str = "architecture_overview" # architecture_overview | api_request_flow | database_flow | deployment_flow | user_journey | iot_pipeline | business_process | incident_flow


class AiGenerationCreate(BaseModel):
    project_id: int
    input_type: str = "natural_language"  # natural_language | markdown | swagger | mermaid | docker_compose | sql_ddl | github_repo | project_content
    input_payload: Dict[str, Any] = Field(default_factory=dict)
    options: AiGenerationOptions = Field(default_factory=AiGenerationOptions)

    @model_validator(mode="before")
    @classmethod
    def normalize_fields(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "project_id" in data and isinstance(data["project_id"], str):
                try:
                    data["project_id"] = int(data["project_id"])
                except ValueError:
                    pass
            if "input_format" in data and "input_type" not in data:
                data["input_type"] = data["input_format"]
            if "input_content" in data and "input_payload" not in data:
                data["input_payload"] = {"content": data["input_content"]}
            elif "input_payload" in data and isinstance(data["input_payload"], str):
                data["input_payload"] = {"content": data["input_payload"]}
        return data


class AiGenerationResponse(BaseModel):
    id: str
    project_id: int
    user_id: int
    status: str  # pending | running | completed | failed | cancelled
    input_type: str
    input_payload: Dict[str, Any]
    options_json: Dict[str, Any]
    result_json: Optional[Dict[str, Any]] = None
    confidence_score: float
    assumptions_json: List[str] = Field(default_factory=list)
    warnings_json: List[str] = Field(default_factory=list)
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AiGenerationApplyRequest(BaseModel):
    selected_scene_indices: Optional[List[int]] = None
    target_scene_id: Optional[str] = None
    mode: str = "create_new_scene"  # create_new_scene | replace_scene | append_stages
