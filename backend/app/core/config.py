import re
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import computed_field

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/schematic"
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    FRONTEND_URL: str = "http://localhost:5173"
    BACKEND_CORS_ORIGINS: List[str] = ["http://localhost:5173"]

    # Asset & File Storage (Local disk storage directory)
    UPLOAD_DIR: str = "uploads"

    GEMINI_API_KEY: str = ""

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

