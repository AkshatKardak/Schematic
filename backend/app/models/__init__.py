# FIX: removed duplicate UserModel / ProjectModel class definitions that were
# re-declaring __tablename__ = 'users' and 'projects' on the same SQLAlchemy
# MetaData instance that user.py and project.py already own.
# SQLAlchemy raises InvalidRequestError: Table 'users' is already defined
# when two ORM classes share the same tablename on the same Base.
#
# The correct pattern: each model lives in its own file and is imported here
# only for re-export so Alembic and deps.py can reference them from one place.

from app.models.user import User  # noqa: F401
from app.models.project import Project  # noqa: F401
from app.models.scene import Scene  # noqa: F401
from app.models.stage import Stage  # noqa: F401
from app.models.asset import Asset  # noqa: F401
from app.models.scene_version import SceneVersion  # noqa: F401
from app.models.analytics_event import AnalyticsEvent  # noqa: F401
from app.models.ai_generation import AiGenerationJob, AiSourceReference  # noqa: F401
from app.models.simulation import SimulationDefinition, SimulationRun, SimulationEvent  # noqa: F401
from app.models.viewer_feedback import ViewerFeedback  # noqa: F401
from app.models.plan import Plan  # noqa: F401
from app.models.subscription import Subscription  # noqa: F401
from app.models.usage_counter import UsageCounter  # noqa: F401
from app.models.workspace import Workspace, Membership  # noqa: F401
from app.models.api_key import ApiKey  # noqa: F401

__all__ = [
    "User",
    "Project",
    "Scene",
    "Stage",
    "Asset",
    "SceneVersion",
    "AnalyticsEvent",
    "AiGenerationJob",
    "AiSourceReference",
    "SimulationDefinition",
    "SimulationRun",
    "SimulationEvent",
    "ViewerFeedback",
    "Plan",
    "Subscription",
    "UsageCounter",
    "Workspace",
    "Membership",
    "ApiKey",
]
