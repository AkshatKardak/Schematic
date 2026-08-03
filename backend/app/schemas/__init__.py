# Re-export all Pydantic v2 schemas from a single entry point.
#
# Route handlers can now do:
#   from app.schemas import ProjectCreate, ProjectResponse
# instead of navigating to the specific file.
#
# Add every new schema here as the API grows.

# Auth
from app.schemas.auth import (
    TokenResponse,
    LoginRequest,
    RegisterRequest,
    RefreshRequest,
)  # noqa: F401

# User
from app.schemas.user import UserResponse  # noqa: F401

# Project
from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
)  # noqa: F401

# Scene
from app.schemas.scene import (
    SceneCreate,
    SceneUpdate,
    SceneResponse,
    SceneConfigSchema,
)  # noqa: F401

# Stage
from app.schemas.stage import (
    StageCreate,
    StageUpdate,
    StageResponse,
    StageReorderRequest,
)  # noqa: F401

# Asset
from app.schemas.asset import (
    AssetResponse,
    UploadUrlRequest,
    UploadUrlResponse,
)  # noqa: F401

# Analytics
from app.schemas.analytics import (
    AnalyticsEventCreate,
    AnalyticsSummaryResponse,
)  # noqa: F401

__all__ = [
    # auth
    "TokenResponse", "LoginRequest", "RegisterRequest", "RefreshRequest",
    # user
    "UserResponse",
    # project
    "ProjectCreate", "ProjectUpdate", "ProjectResponse",
    # scene
    "SceneCreate", "SceneUpdate", "SceneResponse", "SceneConfigSchema",
    # stage
    "StageCreate", "StageUpdate", "StageResponse", "StageReorderRequest",
    # asset
    "AssetResponse", "UploadUrlRequest", "UploadUrlResponse",
    # analytics
    "AnalyticsEventCreate", "AnalyticsSummaryResponse",
]
