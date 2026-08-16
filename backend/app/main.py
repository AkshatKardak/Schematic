import logging
import asyncio
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

logging.basicConfig(
    level=logging.INFO,
    format='{"time": "%(asctime)s", "level": "%(levelname)s", "name": "%(name)s", "msg": %(message)s}',
)
logger = logging.getLogger("schematic.api")


class StructuredLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start_time = time.perf_counter()
        response = await call_next(request)
        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

        if response.status_code >= 400 or request.url.path.startswith("/api/v1/auth"):
            user_id = getattr(request.state, "user_id", None)
            logger.info(
                '{"path": "%s", "method": "%s", "status": %d, "duration_ms": %.2f, "user_id": "%s"}',
                request.url.path,
                request.method,
                response.status_code,
                duration_ms,
                user_id or "anonymous",
            )
        return response


try:
    from app.core.config import settings
except Exception:
    settings = None  # type: ignore

from app.core.limiter import limiter


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        from app.services.asset_service import ensure_bucket_and_cors_exist
        await asyncio.to_thread(ensure_bucket_and_cors_exist)
    except Exception as exc:
        logger.warning("Startup bucket/CORS initialization notice: %s", exc)
    yield


app = FastAPI(
    title="Schematic — Product Explainer Engine API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(StructuredLoggingMiddleware)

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
from app.api.v1.versions import router as versions_router
from app.api.v1.ai import router as ai_router
from app.api.v1.simulations import router as simulations_router
from app.api.v1.collaboration import router as collaboration_router
from app.api.v1.export import router as export_router
from app.api.v1.plugins import router as plugins_router

app.include_router(auth_router,        prefix="/api/v1/auth",      tags=["auth"])
app.include_router(projects_router,    prefix="/api/v1/projects",  tags=["projects"])
app.include_router(scenes_router,      prefix="/api/v1",           tags=["scenes"])
app.include_router(stages_router,      prefix="/api/v1",           tags=["stages"])
app.include_router(assets_router,      prefix="/api/v1",           tags=["assets"])
app.include_router(public_router,      prefix="/api/v1",           tags=["public"])
app.include_router(analytics_router,   prefix="/api/v1",           tags=["analytics"])
app.include_router(markdown_router,    prefix="/api/v1",           tags=["markdown"])
app.include_router(versions_router,    prefix="/api/v1",           tags=["versions"])
app.include_router(ai_router,          prefix="/api/v1/ai",        tags=["ai"])
app.include_router(simulations_router,  prefix="/api/v1",           tags=["simulations"])
app.include_router(collaboration_router, prefix="/api/v1",          tags=["collaboration"])
app.include_router(export_router,       prefix="/api/v1",          tags=["export"])
app.include_router(plugins_router,      prefix="/api/v1",          tags=["plugins"])

logger.info("Schematic API started")
