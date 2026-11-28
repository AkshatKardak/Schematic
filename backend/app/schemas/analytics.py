from enum import Enum
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List
from datetime import datetime
import uuid


class PublicEventType(str, Enum):
    VIEW = "view"
    STAGE_REACHED = "stage_reached"
    SCROLL_COMPLETE = "scroll_complete"


class EventCreate(BaseModel):
    event_type: PublicEventType
    stage_index: Optional[int] = Field(None, ge=0, le=500)
    session_id: str = ""

    def model_post_init(self, __context: object) -> None:
        if not self.session_id:
            self.session_id = str(uuid.uuid4())


class BatchEventsCreate(BaseModel):
    events: List[EventCreate] = Field(default_factory=list)


class StageDropoff(BaseModel):
    stage_index: int
    reached: int
    reach_count: Optional[int] = None

    def model_post_init(self, __context: object) -> None:
        if self.reach_count is None:
            self.reach_count = self.reached


class AnalyticsSummary(BaseModel):
    total_views: int = 0
    unique_viewers: int = 0
    completion_rate: float = 0.0
    avg_session_duration_sec: float = 0.0
    view_count: int = 0
    scroll_complete_rate: float = 0.0
    per_stage_dropoff: List[StageDropoff] = Field(default_factory=list)
    stage_dropoff: List[StageDropoff] = Field(default_factory=list)


class FunnelStage(BaseModel):
    stage_name: str
    count: int
    percentage: float


class AnalyticsFunnelResponse(BaseModel):
    total_sessions: int
    funnel: List[FunnelStage] = Field(default_factory=list)


class RecommendationItem(BaseModel):
    id: str
    type: str  # warning | suggestion | highlight
    title: str
    description: str
    actionable_step: Optional[str] = None


class ViewerFeedbackCreate(BaseModel):
    stage_id: Optional[str] = None
    session_id: str = ""
    rating: str = "useful"  # confusing | too_technical | too_slow | missing_info | useful
    comment: Optional[str] = None


class ViewerFeedbackResponse(BaseModel):
    id: str
    scene_id: str
    stage_id: Optional[str] = None
    session_id: str
    rating: str
    comment: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Aliases — __init__.py exports these names
AnalyticsEventCreate = EventCreate
AnalyticsSummaryResponse = AnalyticsSummary
