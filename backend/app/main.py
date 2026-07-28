import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

logging.basicConfig(
    level=logging.INFO,
    format='{"time": "%(asctime)s", "level": "%(levelname)s", "name": "%(name)s", "msg": %(message)s}',
)
logger = logging.getLogger(__name__)

try:
    from app.core.config import settings
except Exception:
    settings = None  # type: ignore

limiter = Limiter(key_func=get_remote_address)

app = FastAPI(
    title="Schematic — Product Explainer Engine API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

allowed_origins = ["http://localhost:5173"]
if settings is not None:
    cors_origins = getattr(settings, "BACKEND_CORS_ORIGINS", None)
    if cors_origins:
        allowed_origins = cors_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["health"])
async def health() -> dict[str, str]:
    return {"status": "ok"}


# Mount all v1 routers
from app.api.v1.auth import router as auth_router
from app.api.v1.projects import router as projects_router
from app.api.v1.scenes import router as scenes_router
from app.api.v1.stages import router as stages_router
from app.api.v1.assets import router as assets_router
from app.api.v1.public import router as public_router
from app.api.v1.analytics import router as analytics_router
from app.api.v1.markdown_import import router as markdown_router

app.include_router(auth_router,      prefix="/api/v1/auth",   tags=["auth"])
app.include_router(projects_router,  prefix="/api/v1",         tags=["projects"])
app.include_router(scenes_router,    prefix="/api/v1",         tags=["scenes"])
app.include_router(stages_router,    prefix="/api/v1",         tags=["stages"])
app.include_router(assets_router,    prefix="/api/v1",         tags=["assets"])
app.include_router(public_router,    prefix="/api/v1",         tags=["public"])
app.include_router(analytics_router, prefix="/api/v1",         tags=["analytics"])
app.include_router(markdown_router,  prefix="/api/v1",         tags=["markdown"])

logger.info("Schematic API started")
