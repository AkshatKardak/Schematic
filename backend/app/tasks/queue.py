"""Background task queue interface using arq and asyncio fallback."""
import logging
import asyncio
from typing import Optional
from arq.connections import ArqRedis, create_pool, RedisSettings
from app.core.config import settings

logger = logging.getLogger("schematic.queue")

_arq_pool: Optional[ArqRedis] = None


async def get_queue_pool() -> Optional[ArqRedis]:
    """Get or initialize arq Redis connection pool."""
    global _arq_pool
    if _arq_pool is not None:
        return _arq_pool

    redis_url = getattr(settings, "REDIS_URL", "redis://localhost:6379/0")
    try:
        from urllib.parse import urlparse
        parsed = urlparse(redis_url)
        redis_settings = RedisSettings(
            host=parsed.hostname or "localhost",
            port=parsed.port or 6379,
            database=int(parsed.path.lstrip("/") or 0) if parsed.path else 0,
            password=parsed.password,
            conn_retries=0,
            conn_timeout=1,
        )
        _arq_pool = await create_pool(redis_settings)
        logger.info("Connected to arq Redis background queue at %s:%s", redis_settings.host, redis_settings.port)
        return _arq_pool
    except Exception as exc:
        logger.warning("Could not connect to Redis for arq queue (%s); using in-process async queue fallback.", exc)
        return None


async def enqueue_ai_generation_job(job_id: str) -> str:
    """Enqueue an AI generation job into arq background queue or async background task."""
    pool = await get_queue_pool()
    if pool is not None:
        try:
            job = await pool.enqueue_job("process_ai_generation", job_id)
            if job:
                logger.info("Enqueued AI generation job %s to arq queue (job_id: %s)", job_id, job.job_id)
                return job.job_id
        except Exception as exc:
            logger.warning("Failed to enqueue into arq (%s); executing via asyncio background task.", exc)

    # In-process asynchronous task fallback
    asyncio.create_task(_run_in_process_job(job_id))
    return f"async-{job_id}"


async def _run_in_process_job(job_id: str) -> None:
    """Execute AI generation job in background without blocking API worker."""
    from app.db.session import async_session_factory
    from app.services.ai_service import run_ai_generation_job
    from app.models.ai_generation import AiGenerationJob
    from sqlalchemy import select

    try:
        async with async_session_factory() as db:
            result = await db.execute(select(AiGenerationJob).where(AiGenerationJob.id == job_id))
            job = result.scalar_one_or_none()
            if job:
                await run_ai_generation_job(db, job)
                await db.commit()
    except asyncio.CancelledError:
        logger.info("Background AI generation job %s cancelled.", job_id)
        raise
    except Exception as exc:
        logger.error("Error running background AI generation job %s: %s", job_id, exc)
