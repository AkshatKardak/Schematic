"""Asset service — S3 / MinIO presigned URL generation, strict verification, and record management."""
import uuid
import logging
import asyncio
from typing import Optional
from fastapi import HTTPException, status

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.models.asset import Asset

logger = logging.getLogger(__name__)


def get_s3_client(endpoint_url: str | None = None):
    """Returns a configured boto3 S3 client using the specified endpoint or default AWS_ENDPOINT_URL."""
    if not settings.AWS_ACCESS_KEY_ID:
        return None
    endpoint = endpoint_url or settings.AWS_ENDPOINT_URL
    return boto3.client(
        "s3",
        region_name=settings.AWS_REGION or "us-east-1",
        endpoint_url=endpoint or None,
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        config=Config(signature_version="s3v4", connect_timeout=1, read_timeout=1, retries={"max_attempts": 1}),
    )


def generate_presigned_put_url(s3_key: str) -> str:
    """
    Generate a presigned PUT URL for browser direct uploads.
    Constructs the S3 client directly using AWS_PUBLIC_ENDPOINT_URL so that the Signature V4
    canonical request uses the browser-accessible host (http://localhost:9000).
    Never mutates the signed URL string after generation.
    """
    if not settings.AWS_ACCESS_KEY_ID:
        return f"/dev/upload-placeholder/{s3_key}"
    try:
        browser_endpoint = settings.AWS_PUBLIC_ENDPOINT_URL or settings.AWS_ENDPOINT_URL
        client = get_s3_client(endpoint_url=browser_endpoint)
        if not client:
            return f"/dev/upload-placeholder/{s3_key}"
        url = client.generate_presigned_url(
            "put_object",
            Params={"Bucket": settings.AWS_BUCKET_NAME, "Key": s3_key},
            ExpiresIn=900,
        )
        return url
    except Exception as exc:
        logger.warning("Presigned URL generation failed: %s", exc)
        return f"/dev/upload-placeholder/{s3_key}"


async def verify_object_exists(s3_key: str) -> bool:
    """Strictly checks if object exists in MinIO/S3 using head_object via internal endpoint."""
    if not settings.AWS_ACCESS_KEY_ID:
        return True
    client = get_s3_client(endpoint_url=settings.AWS_ENDPOINT_URL)
    if not client:
        return True
    try:
        await asyncio.to_thread(
            client.head_object,
            Bucket=settings.AWS_BUCKET_NAME,
            Key=s3_key,
        )
        return True
    except ClientError as exc:
        error_code = str(exc.response.get("Error", {}).get("Code", ""))
        status_code = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode", 0)
        if error_code in ("404", "NoSuchKey", "NotFound") or status_code == 404:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Asset file '{s3_key}' has not been uploaded to object storage yet.",
            )
        else:
            logger.error("Storage error during head_object for %s: %s", s3_key, exc)
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Storage service communication failed.",
            )
    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Unexpected error verifying storage object %s: %s", s3_key, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Storage service unavailable.",
        )


async def get_asset(db: AsyncSession, asset_id: str) -> Optional[Asset]:
    result = await db.execute(select(Asset).where(Asset.id == asset_id))
    return result.scalar_one_or_none()


async def delete_asset_object_and_record(db: AsyncSession, asset: Asset) -> None:
    """Removes the object from storage (S3/MinIO) using internal endpoint and deletes DB record."""
    if settings.AWS_ACCESS_KEY_ID and asset.s3_key:
        client = get_s3_client(endpoint_url=settings.AWS_ENDPOINT_URL)
        if client:
            try:
                await asyncio.to_thread(
                    client.delete_object,
                    Bucket=settings.AWS_BUCKET_NAME,
                    Key=asset.s3_key,
                )
            except ClientError as exc:
                error_code = str(exc.response.get("Error", {}).get("Code", ""))
                status_code = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode", 0)
                if error_code not in ("404", "NoSuchKey", "NotFound") and status_code != 404:
                    logger.error("Storage deletion error for s3_key=%s: %s", asset.s3_key, exc)
                    raise HTTPException(
                        status_code=status.HTTP_502_BAD_GATEWAY,
                        detail="Failed to delete object from storage.",
                    )
            except Exception as exc:
                logger.error("Unexpected error deleting storage object %s: %s", asset.s3_key, exc)
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Storage service error during deletion.",
                )
    await db.delete(asset)
    await db.flush()


def ensure_bucket_and_cors_exist():
    """Idempotently ensures the target S3/MinIO bucket exists and CORS is configured for browser uploads."""
    if not settings.AWS_ACCESS_KEY_ID:
        return
    try:
        client = get_s3_client(endpoint_url=settings.AWS_ENDPOINT_URL)
        if not client:
            return

        # 1. Create bucket if missing
        try:
            client.head_bucket(Bucket=settings.AWS_BUCKET_NAME)
        except Exception:
            try:
                client.create_bucket(Bucket=settings.AWS_BUCKET_NAME)
                logger.info("Created MinIO bucket '%s'", settings.AWS_BUCKET_NAME)
            except Exception as exc:
                logger.warning("Bucket creation check notice for '%s': %s", settings.AWS_BUCKET_NAME, exc)

        # 2. Put CORS configuration for frontend origin
        allowed_origins = getattr(settings, "BACKEND_CORS_ORIGINS", None) or [settings.FRONTEND_URL] or ["http://localhost:5173"]
        cors_config = {
            "CORSRules": [
                {
                    "AllowedHeaders": ["*"],
                    "AllowedMethods": ["GET", "PUT", "POST", "HEAD", "DELETE"],
                    "AllowedOrigins": allowed_origins,
                    "ExposeHeaders": ["ETag"],
                    "MaxAgeSeconds": 3600,
                }
            ]
        }
        client.put_bucket_cors(Bucket=settings.AWS_BUCKET_NAME, CORSConfiguration=cors_config)
        logger.info("Configured MinIO CORS rules for %s on bucket '%s'", allowed_origins, settings.AWS_BUCKET_NAME)
    except Exception as exc:
        logger.warning("MinIO bucket/CORS setup notice: %s", exc)


def get_public_asset_url(s3_key: str) -> str:
    """Return a CDN/public URL for a confirmed asset."""
    base = settings.AWS_PUBLIC_ENDPOINT_URL or settings.AWS_ENDPOINT_URL or "http://localhost:9000"
    return f"{base.rstrip('/')}/{settings.AWS_BUCKET_NAME}/{s3_key}"
