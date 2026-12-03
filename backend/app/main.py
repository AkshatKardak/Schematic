import logging
import asyncio
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

logging.basicConfig(
    level=logging.INFO,
    format='{"time": "%(asctime)s", "level": "%(levelname)s", "name": "%(name)s", "msg": %(message)s}',
)
logger = logging.getLogger("schematic.api")
# Transport logger writes full URLs including ?key=; silence to WARNING to prevent leaking keys in query params
logging.getLogger("httpx").setLevel(logging.WARNING)


class StructuredLoggingMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start_time = time.perf_counter()
        response = await call_next(request)
        duration_s = time.perf_counter() - start_time
        duration_ms = round(duration_s * 1000, 2)

        try:
            from app.core.metrics import REQUEST_DURATION
            REQUEST_DURATION.labels(
                method=request.method,
                path=request.url.path,
                status=response.status_code,
            ).observe(duration_s)
        except Exception:
            pass

        if response.status_code >= 400 or request.url.path.startswith("/api/auth") or request.url.path.startswith("/api/v1/auth"):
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


class ApiV1RedirectMiddleware(BaseHTTPMiddleware):
    """Transparently redirects legacy /api/v1/* calls to /api/* via 307 Temporary Redirect."""

    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        raw_path = request.scope.get("raw_path", b"").decode("latin1")
        if ".." in path or "%2e%2e" in raw_path.lower():
            from fastapi.responses import JSONResponse
            return JSONResponse(status_code=400, content={"detail": "Path traversal detected"})

        if path == "/api/v1":
            from fastapi.responses import RedirectResponse
            target_url = request.url.replace(path="/api")
            return RedirectResponse(url=str(target_url), status_code=307)
        elif path.startswith("/api/v1/"):
            from fastapi.responses import RedirectResponse
            new_path = "/api" + path[len("/api/v1"):]
            target_url = request.url.replace(path=new_path)
            return RedirectResponse(url=str(target_url), status_code=307)
        return await call_next(request)



try:
    from app.core.config import settings
except Exception:
    settings = None  # type: ignore

from app.core.limiter import limiter


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Schematic API service initialized")

    # Ensure local upload directory exists
    try:
        from app.services.asset_service import ensure_bucket_and_cors_exist
        await asyncio.to_thread(ensure_bucket_and_cors_exist)
    except Exception as exc:
        logger.warning("Upload directory initialization notice: %s", exc)

    # Initialize OpenTelemetry distributed tracing
    try:
        from app.core.telemetry import setup_telemetry
        setup_telemetry(service_name="schematic-api", app=app)
    except Exception as exc:
        logger.warning("Telemetry initialization notice: %s", exc)

    yield


def create_app() -> FastAPI:
    application = FastAPI(
        title="Schematic — Product Explainer Engine API",
        version="0.1.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # Authenticated asset downloads (do not serve uploads directory statically for unconfirmed/anonymous access)
    from app.api.assets import download_asset_by_key
    application.add_api_route("/uploads/{s3_key:path}", download_asset_by_key, methods=["GET"], tags=["assets"])

    application.state.limiter = limiter
    application.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
    application.add_middleware(ApiV1RedirectMiddleware)
    application.add_middleware(StructuredLoggingMiddleware)

    allowed_origins = ["http://localhost:5173"]
    if settings is not None:
        cors_origins = getattr(settings, "BACKEND_CORS_ORIGINS", None)
        if cors_origins:
            allowed_origins = cors_origins

    if getattr(settings, "ENVIRONMENT", "development") == "production":
        if "*" in allowed_origins or any(o.strip() == "*" for o in allowed_origins):
            raise RuntimeError("CRITICAL: Production startup aborted. Wildcard '*' CORS origin is not permitted in production.")

    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/health", tags=["health"])
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @application.get("/metrics", tags=["observability"])
    async def metrics():
        from fastapi import Response
        from app.core.metrics import get_metrics_payload
        content, content_type = get_metrics_payload()
        return Response(content=content, media_type=content_type)

    # Mount unified API router (single /api mount)
    from app.api.router import build_api_router
    application.include_router(build_api_router(), prefix="/api")
    if getattr(settings, "ENABLE_LEGACY_ML_MODEL", False):
        from app.api.ml import router as ml_router
        application.include_router(ml_router, prefix="/ml", tags=["ml"], include_in_schema=False)

    if getattr(settings, "ENABLE_COLLABORATION_API", False):
        from app.api.collaboration import websocket_scene_collaboration
        application.add_api_websocket_route("/api/ws/scenes/{scene_id}", websocket_scene_collaboration)
        application.add_api_websocket_route("/api/v1/ws/scenes/{scene_id}", websocket_scene_collaboration)

    return application


app = create_app()
logger.info("Schematic API started")
