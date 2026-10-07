from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field


from enum import Enum


class SimulationMode(str, Enum):
    DECLARED = "declared"  # Deterministic explainer walkthrough; declarative steps without fabricated random failures
    REPLAY = "replay"      # Executes real recorded traces (OpenTelemetry / HAR / Postman)


class SimulationStepConfig(BaseModel):
    stage_id: Optional[str] = None
    step_index: int = 0
    action: str = "http_request"  # http_request | webhook | database_query | queue_publish | iot_telemetry | auth_verify
    method: str = "POST"
    path: str = "/api/v1/resource"
    headers: Dict[str, str] = Field(default_factory=dict)
    input_payload: Dict[str, Any] = Field(default_factory=dict)
    mock_response: Dict[str, Any] = Field(default_factory=dict)
    illustrative_response: Optional[Dict[str, Any]] = None
    expected_status: int = 200
    duration_ms: int = 100
    success_rate: float = 1.0  # 0.0 to 1.0 (illustrative metric)
    retry_count: int = 0
    error_message: Optional[str] = None


class SimulationCreate(BaseModel):
    name: str = "System Flow Simulation"
    description: Optional[str] = None
    flow_type: str = "http"
    steps_config: List[SimulationStepConfig] = Field(default_factory=list)


class SimulationResponse(BaseModel):
    id: str
    scene_id: str
    name: str
    description: Optional[str] = None
    flow_type: str
    steps_config: List[Dict[str, Any]] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SimulationEventResponse(BaseModel):
    id: str
    run_id: str
    stage_id: Optional[str] = None
    step_index: int
    action: str
    status: str  # success | failed | retried
    duration_ms: int
    request_payload: Dict[str, Any] = Field(default_factory=dict)
    response_payload: Dict[str, Any] = Field(default_factory=dict)
    error_message: Optional[str] = None
    timestamp: datetime

    model_config = ConfigDict(from_attributes=True)


class SimulationRunResponse(BaseModel):
    id: str
    simulation_definition_id: str
    scene_id: str
    user_id: int
    mode: str = "declared"
    status: str  # pending | running | completed | failed | cancelled
    started_at: datetime
    completed_at: Optional[datetime] = None
    total_duration_ms: int
    success: bool
    summary: Dict[str, Any] = Field(default_factory=dict)
    events: List[SimulationEventResponse] = Field(default_factory=list)

    model_config = ConfigDict(from_attributes=True)
