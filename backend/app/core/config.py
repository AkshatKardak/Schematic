import re
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import computed_field, model_validator

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    ENVIRONMENT: str = "development"

    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/schematic"
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:5173"]
    TRUST_PROXY_HEADERS: bool = False

    # Asset & File Storage (Local disk storage directory / S3 compatible)
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_BYTES: int = 25 * 1024 * 1024  # 25 MB default limit
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_ENDPOINT_URL: str = "http://minio:9000"
    AWS_PUBLIC_ENDPOINT_URL: str = "http://localhost:9000"
    AWS_BUCKET_NAME: str = "schematic-assets"
    AWS_REGION: str = "us-east-1"
    AWS_EC2_METADATA_DISABLED: str = "true"

    # AI Pipeline Configuration
    AI_PROVIDER: str = "gemini"
    # Note: gemini-3.6-flash is recommended default; gemini-3.8-flash is alternative preview (2.5 flash retired)
    AI_MODEL: str = "gemini-3.6-flash"
    GEMINI_MODEL: str = "gemini-3.6-flash"
    GEMINI_MODEL_LITE: str = "gemini-3.5-flash-lite"
    AI_TIMEOUT_SECONDS: int = 30
    AI_MAX_RETRIES: int = 3
    GEMINI_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "openai/gpt-oss-120b"
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_MODEL: str = "google/gemma-3-27b-it:free"

    # Redis Pub/Sub & Shared Cache
    REDIS_URL: str = "redis://localhost:6379/0"

    # OpenTelemetry Tracing
    OTEL_EXPORTER_OTLP_ENDPOINT: str = ""

    # Transactional Email (Resend)
    RESEND_API_KEY: str = ""
    EMAIL_FROM: str = "Schematic <notifications@schematic.dev>"

    # Billing & Payments (Razorpay)
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""

    # Feature flags & deprecated endpoints
    ENABLE_LEGACY_ML_MODEL: bool = False
    ENABLE_ANALYTICS_API: bool = False
    ENABLE_COLLABORATION_API: bool = False
    ENABLE_INLINE_AI_FALLBACK: bool = True

    # Clerk Authentication
    CLERK_PUBLISHABLE_KEY: str = ""
    CLERK_SECRET_KEY: str = ""
    CLERK_JWT_KEY: str = ""
    CLERK_AUTHORIZED_PARTIES: List[str] = ["http://localhost:5173"]
    CLERK_WEBHOOK_SIGNING_SECRET: str = ""

    @model_validator(mode="after")
    def enforce_production_secrets(self) -> "Settings":
        if self.ENVIRONMENT == "production":
            insecure_keys = {
                "change-me-in-production",
                "change-me-in-production-use-secrets-token-hex-32",
                "ci-test-secret-key-for-schematic-32-chars-long",
                "",
            }
            if self.SECRET_KEY in insecure_keys or len(self.SECRET_KEY) < 32 or not self.AWS_ACCESS_KEY_ID or self.AWS_ACCESS_KEY_ID == "minioadmin":
                raise ValueError(
                    "CRITICAL: Production startup aborted. SECRET_KEY / AWS credentials must be set to non-default values."
                )
            if any(origin.strip() == "*" for origin in self.BACKEND_CORS_ORIGINS):
                raise ValueError(
                    "CRITICAL: Production startup aborted. Wildcard '*' CORS origin is not permitted in production."
                )
        return self

    @computed_field
    @property
    def async_database_url(self) -> str:
        """Normalizes standard PostgreSQL / Neon connection strings to SQLAlchemy asyncpg format."""
        url = self.DATABASE_URL
        if url.startswith("postgres://"):
            url = url.replace("postgres://", "postgresql+asyncpg://", 1)
        elif url.startswith("postgresql://"):
            url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
        elif url.startswith("postgresql+psycopg://"):
            url = url.replace("postgresql+psycopg://", "postgresql+asyncpg://", 1)

        # Normalize query params for asyncpg (replace sslmode with ssl, strip unsupported flags)
        url = re.sub(r'sslmode=[^&]*', 'ssl=require', url)
        url = re.sub(r'&?channel_binding=[^&]*', '', url)
        url = re.sub(r'\?&', '?', url)
        url = url.rstrip('?&')
        return url

settings = Settings()

