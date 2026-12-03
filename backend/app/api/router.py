from fastapi import APIRouter
from app.core.config import settings
from app.api.auth import router as auth_router
from app.api.projects import router as projects_router
from app.api.scenes import router as scenes_router
from app.api.stages import router as stages_router
from app.api.assets import router as assets_router
from app.api.public import router as public_router
from app.api.analytics import router as analytics_router
from app.api.markdown_import import router as markdown_router
from app.api.versions import router as versions_router
from app.api.ai import router as ai_router
from app.api.simulations import router as simulations_router
from app.api.collaboration import router as collaboration_router
from app.api.export import router as export_router
from app.api.ml import router as ml_router


def build_api_router() -> APIRouter:
    router = APIRouter()

    router.include_router(auth_router, prefix="/auth", tags=["auth"])
    router.include_router(projects_router, prefix="/projects", tags=["projects"])
    router.include_router(scenes_router, tags=["scenes"])
    router.include_router(stages_router, tags=["stages"])
    router.include_router(assets_router, tags=["assets"])
    router.include_router(public_router, tags=["public"])
    if settings.ENABLE_ANALYTICS_API:
        router.include_router(analytics_router, tags=["analytics"])
    router.include_router(markdown_router, tags=["markdown"])
    router.include_router(versions_router, tags=["versions"])
    router.include_router(ai_router, prefix="/ai", tags=["ai"])
    router.include_router(simulations_router, tags=["simulations"])
    if settings.ENABLE_COLLABORATION_API:
        router.include_router(collaboration_router, tags=["collaboration"])
    router.include_router(export_router, tags=["export"])
    if settings.ENABLE_LEGACY_ML_MODEL:
        router.include_router(ml_router, prefix="/ml", tags=["ml"])

    # Graceful deprecation handler for any cached client requests
    @router.get("/billing/plans", include_in_schema=False)
    async def get_deprecated_billing_plans():
        return []

    return router


api_router = build_api_router()
