"""Pytest fixtures shared across all test modules."""
import asyncio
from typing import AsyncGenerator

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker

from app.main import app
from app.core.deps import get_db
from app.db.base import Base
import app.models as _models  # noqa: F401 - Register all models with Base.metadata
import os
from app.core.limiter import limiter

from sqlalchemy.pool import StaticPool

# Use TEST_DATABASE_URL or DATABASE_URL if explicitly set (e.g., in CI), otherwise default to local isolated in-memory SQLite
_db_env = os.environ.get("TEST_DATABASE_URL") or os.environ.get("DATABASE_URL") or "sqlite+aiosqlite:///:memory:"
if _db_env.startswith("postgres://"):
    _db_env = _db_env.replace("postgres://", "postgresql+asyncpg://", 1)
elif _db_env.startswith("postgresql://") and not _db_env.startswith("postgresql+asyncpg://"):
    _db_env = _db_env.replace("postgresql://", "postgresql+asyncpg://", 1)

TEST_DB_URL = _db_env

if "sqlite" in TEST_DB_URL:
    engine = create_async_engine(
        TEST_DB_URL,
        echo=False,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
else:
    engine = create_async_engine(TEST_DB_URL, echo=False)

TestSession = async_sessionmaker(engine, expire_on_commit=False)

import app.db.session as app_db_session
import app.core.deps as app_core_deps
import app.api.collaboration as app_api_collab

app_db_session.engine = engine
app_db_session.async_session_factory = TestSession
app_core_deps.async_session_factory = TestSession
app_api_collab.async_session_factory = TestSession



@pytest_asyncio.fixture(scope="session", autouse=True)
async def create_tables():
    limiter.enabled = False
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)


@pytest_asyncio.fixture
async def db() -> AsyncGenerator[AsyncSession, None]:
    async with TestSession() as session:
        yield session


@pytest_asyncio.fixture
async def client(db: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    limiter.enabled = False
    app.dependency_overrides[get_db] = lambda: db
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test", follow_redirects=True
    ) as ac:
        yield ac
    app.dependency_overrides.clear()
    for task in asyncio.all_tasks():
        if task is not asyncio.current_task() and not task.done():
            task.cancel()
    await asyncio.sleep(0)
