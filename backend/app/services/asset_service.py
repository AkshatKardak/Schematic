"""Asset service — Local disk storage and asset management (Zero external cloud required)."""
import os
import uuid
import asyncio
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
    """Returns local filesystem path for a given asset key with strict path-traversal protection."""
    if not s3_key or not s3_key.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Asset key cannot be empty")

    clean_key = s3_key.replace("\\", "/")
    # Reject path traversal components
    parts = clean_key.split("/")
    if any(p == ".." for p in parts):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid path: traversal detected")

    normalized = os.path.normpath(s3_key)
    if os.path.isabs(normalized) or normalized.startswith("..") or any(p == ".." for p in normalized.replace("\\", "/").split("/")):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid path: traversal detected")

    base = Path(settings.UPLOAD_DIR).resolve()
    target = (base / normalized).resolve()

    try:
        if not target.is_relative_to(base) or target == base:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid path: outside upload directory")
    except AttributeError:
        if not str(target).startswith(str(base)) or target == base:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid path: outside upload directory")

    return target


def validate_magic_bytes(header: bytes, asset_type: str) -> bool:
    """Validates the beginning bytes of an uploaded file against the declared asset type."""
    if not header or len(header) < 4:
        return False

    if asset_type in ("image", "icon"):
        # PNG: 89 50 4E 47 0D 0A 1A 0A
        if header.startswith(b"\x89PNG\r\n\x1a\n"):
            return True
        # JPEG: FF D8 FF
        if header.startswith(b"\xff\xd8\xff"):
            return True
        # GIF: GIF87a or GIF89a
        if header.startswith(b"GIF87a") or header.startswith(b"GIF89a"):
            return True
        # WebP: RIFF....WEBP
        if header.startswith(b"RIFF") and len(header) >= 12 and header[8:12] == b"WEBP":
            return True
        # SVG: XML or SVG text tag in initial header
        stripped = header.lstrip()
        if stripped.startswith(b"<?xml") or stripped.startswith(b"<svg") or b"<svg" in header[:512].lower():
            return True
        return False

    elif asset_type == "video":
        # WebM: 1A 45 DF A3
        if header.startswith(b"\x1a\x45\xdf\xa3"):
            return True
        # MP4: bytes 4-8 is 'ftyp'
        if len(header) >= 8 and header[4:8] == b"ftyp":
            return True
        return False

    elif asset_type == "audio":
        # MP3: ID3 or sync frame
        if header.startswith(b"ID3") or header.startswith(b"\xff\xfb") or header.startswith(b"\xff\xf3") or header.startswith(b"\xff\xf2"):
            return True
        # WAV: RIFF....WAVE
        if header.startswith(b"RIFF") and len(header) >= 12 and header[8:12] == b"WAVE":
            return True
        # OGG: OggS
        if header.startswith(b"OggS"):
            return True
        # M4A: bytes 4-8 is 'ftyp'
        if len(header) >= 8 and header[4:8] == b"ftyp":
            return True
        return False

    return False


def generate_presigned_put_url(s3_key: str) -> str:
    """Generates direct local upload URL for browser or client uploads."""
    return f"/api/v1/assets/upload-file/{s3_key}"


async def verify_object_exists(s3_key: str) -> bool:
    """Checks if object exists on local disk with path-traversal safety."""
    try:
        path = get_upload_path(s3_key)
        return await asyncio.to_thread(path.is_file)
    except Exception:
        return False


async def get_asset(db: AsyncSession, asset_id: str) -> Optional[Asset]:
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    return result.scalar_one_or_none()


async def delete_asset_object_and_record(db: AsyncSession, asset: Asset) -> None:
    """Removes the file from local storage if present and deletes the DB record."""
    if asset.s3_key:
        try:
            path = get_upload_path(asset.s3_key)
            if await asyncio.to_thread(path.exists):
                await asyncio.to_thread(path.unlink)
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
