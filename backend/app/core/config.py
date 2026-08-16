from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import List

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    DATABASE_URL: str = "postgresql+psycopg://postgres:postgres@localhost:5432/schematic"
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:5173"]

    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_ENDPOINT_URL: str = ""        # Internal Docker or S3/R2 endpoint
    AWS_PUBLIC_ENDPOINT_URL: str = "" # Browser-accessible endpoint for local MinIO (e.g. http://localhost:9000)
    AWS_BUCKET_NAME: str = "schematic-assets"
    AWS_REGION: str = "auto"
    AWS_EC2_METADATA_DISABLED: str = "true"

    GEMINI_API_KEY: str = ""

settings = Settings()
