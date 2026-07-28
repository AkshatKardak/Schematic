from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.core.config import settings

engine = create_async_engine(settings.DB_URL, echo=True, future=True)
AsyncSessionLocal = async_sessionmaker(engine correto)