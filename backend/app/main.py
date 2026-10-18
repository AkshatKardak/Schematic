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


import os
from pathlib import Path
from fastapi.staticfiles import StaticFiles

try:
    from app.core.config import settings
except Exception:
    settings = None  # type: ignore

from app.core.limiter import limiter


@asynccontextmanager
async def lifespan(app: FastAPI):
    env_name = getattr(settings, "ENVIRONMENT", "unknown") if settings else "unknown"
    ai_provider = getattr(settings, "AI_PROVIDER", "none") if settings else "none"
    db_host = "unknown"
    if settings and getattr(settings, "DATABASE_URL", None):
        try:
            from urllib.parse import urlsplit
            parsed = urlsplit(settings.DATABASE_URL)
            db_host = parsed.hostname or "unknown"
            if parsed.port:
                db_host = f"{db_host}:{parsed.port}"
        except Exception:
            db_host = "masked"
    logger.info("Schematic API lifespan starting — env: %s, db_host: %s, ai_provider: %s", env_name, db_host, ai_provider)

    # Ensure local upload directory exists
    try:
        from app.services.asset_service import ensure_bucket_and_cors_exist
        await asyncio.to_thread(ensure_bucket_and_cors_exist)
    except Exception as exc:
        logger.warning("Upload directory initialization notice: %s", exc)
    yield


app = FastAPI(
    title="Schematic — Product Explainer Engine API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Authenticated asset downloads (do not serve uploads directory statically for unconfirmed/anonymous access)
from app.api.assets import download_asset_by_key
app.add_api_route("/uploads/{s3_key:path}", download_asset_by_key, methods=["GET"], tags=["assets"])

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(StructuredLoggingMiddleware)

allowed_origins = ["http://localhost:5173"]
if settings is not None:
    cors_origins = getattr(settings, "BACKEND_CORS_ORIGINS", None)
    if cors_origins:
        allowed_origins = cors_origins

if getattr(settings, "ENVIRONMENT", "development") == "production":
    if "*" in allowed_origins or any(o.strip() == "*" for o in allowed_origins):
        raise RuntimeError("CRITICAL: Production startup aborted. Wildcard '*' CORS origin is not permitted in production.")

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


@app.get("/metrics", tags=["observability"])
async def metrics():
    from fastapi import Response
    from app.core.metrics import get_metrics_payload
    content, content_type = get_metrics_payload()
    return Response(content=content, media_type=content_type)


# Mount unified API routers
from app.api import api_router

app.include_router(api_router, prefix="/api/v1")
app.include_router(api_router, prefix="/api")

logger.info("Schematic API started")
