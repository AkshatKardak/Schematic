"""Asset service — S3 / MinIO presigned URL generation and record management."""
import uuid
import logging
from typing import Optional

import boto3
from botocore.config import Config
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.asset import Asset

logger = logging.getLogger(__name__)


def get_s3_client():
    """Returns a configured boto3 S3 client, or None if credentials are missing."""
    if not settings.AWS_ACCESS_KEY_ID:
        return None
    return boto3.client(
        "s3",
        region_name=settings.AWS_REGION or "us-east-1",
        endpoint_url=settings.AWS_ENDPOINT_URL or None,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        config=Config(signature_version="s3v4"),
    )


def generate_presigned_put_url(s3_key: str) -> str:
    """Generate a presigned PUT URL for browser direct uploads."""
    if not settings.AWS_ACCESS_KEY_ID:
        return f"/dev/upload-placeholder/{s3_key}"
    try:
        client = get_s3_client()
        if not client:
            return f"/dev/upload-placeholder/{s3_key}"
        url = client.generate_presigned_url(
            "put_object",
            Params={"Bucket": settings.AWS_BUCKET_NAME, "Key": s3_key},
            ExpiresIn=900,
        )
        if (
            settings.AWS_PUBLIC_ENDPOINT_URL
            and settings.AWS_ENDPOINT_URL
            and settings.AWS_PUBLIC_ENDPOINT_URL != settings.AWS_ENDPOINT_URL
        ):
            url = url.replace(settings.AWS_ENDPOINT_URL, settings.AWS_PUBLIC_ENDPOINT_URL, 1)
        return url
    except Exception as exc:
        logger.warning("presigned URL generation failed: %s", exc)
        return f"/dev/upload-placeholder/{s3_key}"


async def get_asset(db: AsyncSession, asset_id: str) -> Optional[Asset]:
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    return result.scalar_one_or_none()


async def delete_asset_object_and_record(db: AsyncSession, asset: Asset) -> None:
    """Removes the object from storage (S3/MinIO) and deletes the DB record."""
    if settings.AWS_ACCESS_KEY_ID:
        try:
            client = get_s3_client()
            if client:
                client.delete_object(Bucket=settings.AWS_BUCKET_NAME, Key=asset.s3_key)
        except Exception as exc:
            logger.warning("Storage object deletion failed for key=%s: %s", asset.s3_key, exc)
    await db.delete(asset)
    await db.flush()


def get_public_asset_url(s3_key: str) -> str:
    """Return a CDN/public URL for a confirmed asset."""
    base = settings.AWS_PUBLIC_ENDPOINT_URL or settings.AWS_ENDPOINT_URL or "http://localhost:9000"
    return f"{base.rstrip('/')}/{settings.AWS_BUCKET_NAME}/{s3_key}"
