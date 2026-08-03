import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from alembic import context
from app.core.config import settings
from app.db.session import create_session
from app.models.user import Base as UserBase
from app.models.project import Base as ProjectBase

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Interpret the config file for Python logging.
# This line sets up loggers basically.
log_groups = config.get_main_logger().getChild("alembic")
log_handlers = log_groups.handlers

import logging

def setup_logging() -> None:
    """Add logging handlers to the Alembic logger."""
    for handler in log_handlers:
        logger = logging.getLogger(handler.name)
        logger.setLevel(logging.INFO)
        logger.propagate = False
        logger.addHandler(handler)

setup_logging()

# set target_metadata so Alembic can autogenerate migration scripts
from app.db.base import Base
target_metadata = Base.metadata


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context so that it will execute
    all commands in plain SQL without actually connecting to the database.

    Offline mode is mostly used for generating .sql upgrade
    scripts.
    """
    url = config.get_main_option("sql_url")
    if url is not None:
        context.configure(
            url=url,
            target_metadata=target_metadata,
            literal_binds=True,
            dialect_opts={"paramstyle": "named"},
        )
    else:
        raise RuntimeError("Database URL not available in config file")

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode.

    In this mode we target an async engine we create from the
    config. This will hetero from our app's async session handling.
    """
    connectable = create_async_engine(
        settings.DATABASE_URL,
        echo=True,
        future=True
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            include_schemas=True,
            render_as_batch=True,
        )
        with connection.begin():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()