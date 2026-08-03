# Re-export all SQLAlchemy ORM models from a single entry point.
#
# This is required so Alembic's autogenerate (`alembic revision --autogenerate`)
# can discover every model by doing:
#
#   from app.models import *
#
# Without this, new models added in separate files would be silently skipped
# and no migration would be generated for them.

from app.models.user import User            # noqa: F401
from app.models.project import Project      # noqa: F401
from app.models.scene import Scene          # noqa: F401
from app.models.stage import Stage          # noqa: F401
from app.models.asset import Asset          # noqa: F401
from app.models.analytics_event import AnalyticsEvent  # noqa: F401

__all__ = [
    "User",
    "Project",
    "Scene",
    "Stage",
    "Asset",
    "AnalyticsEvent",
]
