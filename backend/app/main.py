from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

try:
    from app.core.config import settings
except Exception:
    settings = None

app = FastAPI(
    title="Product Explainer Engine API",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

allowed_origins = ["http://localhost:5173"]

if settings is not None:
    frontend_url = getattr(settings, "FRONTEND_URL", None)
    backend_cors_origins = getattr(settings, "BACKEND_CORS_ORIGINS", None)

    if isinstance(backend_cors_origins, list) and backend_cors_origins:
        allowed_origins = backend_cors_origins
    elif frontend_url:
        allowed_origins = [frontend_url]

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


# Include routers only if they exist, so the app can still boot
try:
    from app.api.v1.auth import router as auth_router

    app.include_router(auth_router, prefix="/api/v1/auth", tags=["auth"])
except Exception:
    pass

try:
    from app.api.v1.projects import router as projects_router

    app.include_router(projects_router, prefix="/api/v1/projects", tags=["projects"])
except Exception:
    pass