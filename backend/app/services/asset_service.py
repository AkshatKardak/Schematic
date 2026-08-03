"""Asset service — S3 presigned URL generation and record management."""
import uuid
from typing import Optional

import boto3
from botocore.config import Config
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.asset import Asset
from app.schemas.asset import AssetType


def _s3_client():
    return boto3.client(
        "s3",
        endpoint_url=settings.S3_ENDPOINT_URL,
        aws_access_key_id=settings.S3_ACCESS_KEY,
        aws_secret_access_key=settings.S3_SECRET_KEY,
        region_name=settings.S3_REGION,
        config=Config(signature_version="s3v4"),
    )


def generate_presigned_put(
    project_id: str, asset_type: AssetType, content_type: str
) -> tuple[str, str]:
    """Return (presigned_put_url, s3_key) for a direct-upload flow."""
    ext_map = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp",
        "image/svg+xml": "svg",
        "video/mp4": "mp4",
    }
    ext = ext_map.get(content_type, "bin")
    key = f"projects/{project_id}/{asset_type.value}/{uuid.uuid4()}.{ext}"
    client = _s3_client()
    url = client.generate_presigned_url(
        "put_object",
        Params={
            "Bucket": settings.S3_BUCKET,
            "Key": key,
            "ContentType": content_type,
        },
        ExpiresIn=300,  # 5 minutes
    )
    return url, key


async def confirm_asset(
    db: AsyncSession,
    project_id: str,
    s3_key: str,
    asset_type: AssetType,
) -> Asset:
    asset = Asset(
        project_id=project_id,
        type=asset_type,
        s3_key=s3_key,
    )
    db.add(asset)
    await db.commit()
    await db.refresh(asset)
    return asset


async def get_asset(db: AsyncSession, asset_id: str) -> Optional[Asset]:
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    return result.scalar_one_or_none()


async def delete_asset(db: AsyncSession, asset: Asset) -> None:
    client = _s3_client()
    client.delete_object(Bucket=settings.S3_BUCKET, Key=asset.s3_key)
    await db.delete(asset)
    await db.commit()


def get_public_url(s3_key: str) -> str:
    """Return a CDN/public URL for a confirmed asset (Cloudflare R2 public bucket)."""
    return f"{settings.S3_PUBLIC_BASE_URL}/{s3_key}"
