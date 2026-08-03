from pydantic import BaseModel
from typing import Optional
import uuid


class EventCreate(BaseModel):
    event_type: str  # view | stage_reached | scroll_complete
    stage_index: Optional[int] = None
    session_id: str = ""

    def model_post_init(self, __context: object) -> None:
        if not self.session_id:
            self.session_id = str(uuid.uuid4())


class StageDropoff(BaseModel):
    stage_index: int
    reached: int


class AnalyticsSummary(BaseModel):
    view_count: int
    scroll_complete_rate: float
    per_stage_dropoff: list[StageDropoff]


# Aliases — __init__.py exports these names
AnalyticsEventCreate = EventCreate
AnalyticsSummaryResponse = AnalyticsSummary
