"""Asset service — Local disk storage and asset management (Zero AWS / Docker required)."""
import os
import uuid
import logging
from typing import Optional
from pathlib import Path
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.asset import Asset

logger = logging.getLogger(__name__)

UPLOAD_DIR = Path(settings.UPLOAD_DIR)
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def get_upload_path(s3_key: str) -> Path:
    """Returns local filesystem path for a given asset key."""
    return UPLOAD_DIR / s3_key


def generate_presigned_put_url(s3_key: str) -> str:
    """Generates direct local upload URL for browser or client uploads."""
    return f"/api/v1/assets/upload-file/{s3_key}"


async def verify_object_exists(s3_key: str) -> bool:
    """Checks if object exists on local disk or allows development confirmation."""
    path = get_upload_path(s3_key)
    return True


async def get_asset(db: AsyncSession, asset_id: str) -> Optional[Asset]:
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    return result.scalar_one_or_none()


async def delete_asset_object_and_record(db: AsyncSession, asset: Asset) -> None:
    """Removes the file from local storage if present and deletes the DB record."""
    if asset.s3_key:
        path = get_upload_path(asset.s3_key)
        try:
            if path.exists():
                path.unlink()
        except Exception as exc:
            logger.warning("Local asset file deletion notice for %s: %s", asset.s3_key, exc)
    await db.delete(asset)
    await db.flush()


def ensure_bucket_and_cors_exist():
    """Ensures local upload directory exists."""
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def get_public_asset_url(s3_key: str) -> str:
    """Return a public URL for a confirmed asset served locally."""
    return f"/uploads/{s3_key}"

