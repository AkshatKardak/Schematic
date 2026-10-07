"""Arq background worker definition for Schematic."""
import logging
from typing import Any
from arq.connections import RedisSettings
from app.core.config import settings

logger = logging.getLogger("schematic.worker")


async def process_ai_generation(ctx: dict[str, Any], job_id: str) -> dict[str, Any]:
    """Worker task to process an AI generation job from the background queue."""
    from app.db.session import async_session_factory
    from app.services.ai_service import run_ai_generation_job
    from app.models.ai_generation import AiGenerationJob
    from sqlalchemy import select

    logger.info("Arq worker processing AI generation job: %s", job_id)
    async with async_session_factory() as db:
        result = await db.execute(select(AiGenerationJob).where(AiGenerationJob.id == job_id))
        job = result.scalar_one_or_none()
        if not job:
            logger.error("Job %s not found in database", job_id)
            return {"status": "not_found", "job_id": job_id}
        
        updated_job = await run_ai_generation_job(db, job)
        await db.commit()
        return {"status": updated_job.status, "job_id": job_id}


async def startup(ctx: dict[str, Any]) -> None:
    logger.info("Schematic arq background worker started")


async def shutdown(ctx: dict[str, Any]) -> None:
    logger.info("Schematic arq background worker shutting down")


def get_redis_settings() -> RedisSettings:
    from urllib.parse import urlparse
    redis_url = getattr(settings, "REDIS_URL", "redis://localhost:6379/0")
    parsed = urlparse(redis_url)
    return RedisSettings(
        host=parsed.hostname or "localhost",
        port=parsed.port or 6379,
        database=int(parsed.path.lstrip("/") or 0) if parsed.path else 0,
        password=parsed.password,
    )


class WorkerSettings:
    """Settings for running arq worker CLI: python -m arq app.tasks.worker.WorkerSettings"""
    functions = [process_ai_generation]
    on_startup = startup
    on_shutdown = shutdown
    redis_settings = get_redis_settings()
    max_jobs = 10
    job_timeout = 120
