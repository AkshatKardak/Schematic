from sqlalchemy.orm import DeclarativeBase

class Base(DeclarativeBase):
    pass

# Import all models here so Alembic can discover them
from app.models.user import User  # noqa: F401, E402
from app.models.project import Project  # noqa: F401, E402
from app.models.scene import Scene  # noqa: F401, E402
from app.models.stage import Stage  # noqa: F401, E402
from app.models.asset import Asset  # noqa: F401, E402
from app.models.analytics_event import AnalyticsEvent  # noqa: F401, E402
