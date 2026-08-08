import logging
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.deps import get_db, get_current_user
from app.core.config import settings
from app.models.user import User
from app.models.project import Project
from app.models.asset import Asset
from app.schemas.asset import AssetUploadRequest, AssetUploadResponse, AssetOut

logger = logging.getLogger(__name__)
router = APIRouter()


def _generate_presigned_url(s3_key: str) -> str:
    """Generate a presigned S3/R2 PUT URL. Returns a placeholder if credentials are not configured."""
    if not settings.AWS_ACCESS_KEY_ID:
        return f"/dev/upload-placeholder/{s3_key}"  # dev fallback
    try:
        import boto3
        from botocore.config import Config
        client = boto3.client(
            "s3",
            region_name=settings.AWS_REGION,
            endpoint_url=settings.AWS_ENDPOINT_URL or None,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            config=Config(signature_version="s3v4"),
        )
        return client.generate_presigned_url(
            "put_object",
            Params={"Bucket": settings.AWS_BUCKET_NAME, "Key": s3_key},
            ExpiresIn=900,
        )
    except Exception as exc:
        logger.warning("presigned URL generation failed: %s", exc)
        return f"/dev/upload-placeholder/{s3_key}"


ALLOWED_ASSET_TYPES = {"icon", "image", "video", "audio"}
ALLOWED_EXTENSIONS = {
    "icon": {".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif"},
    "image": {".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif"},
    "video": {".mp4", ".webm"},
    "audio": {".mp3", ".wav", ".ogg", ".m4a"},
}


@router.post("/projects/{project_id}/assets/upload-url", response_model=AssetUploadResponse)
async def request_upload_url(
    project_id: str,
    body: AssetUploadRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Project).where(Project.id == project_id, Project.owner_id == current_user.id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Project not found")

    if body.type not in ALLOWED_ASSET_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid asset type '{body.type}'. Must be one of {sorted(ALLOWED_ASSET_TYPES)}",
        )

    # Sanitize filename & validate extension
    clean_filename = body.filename.split("/")[-1].split("\\")[-1]
    if not clean_filename or "." not in clean_filename:
        raise HTTPException(status_code=400, detail="Invalid filename: missing extension")

    ext = f".{clean_filename.rsplit('.', 1)[-1].lower()}"
    allowed_exts = ALLOWED_EXTENSIONS.get(body.type, set())
    if ext not in allowed_exts:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid extension '{ext}' for asset type '{body.type}'. Allowed: {sorted(allowed_exts)}",
        )

    s3_key = f"{project_id}/{uuid.uuid4().hex}/{clean_filename}"
    asset = Asset(project_id=project_id, type=body.type, s3_key=s3_key, confirmed=False)
    db.add(asset)
    await db.flush()

    upload_url = _generate_presigned_url(s3_key)
    return AssetUploadResponse(asset_id=asset.id, upload_url=upload_url, s3_key=s3_key)



@router.post("/assets/{asset_id}/confirm", response_model=AssetOut)
async def confirm_asset(
    asset_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Asset).join(Project, Asset.project_id == Project.id)
        .where(Asset.id == asset_id, Project.owner_id == current_user.id)
    )
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    asset.confirmed = True
    return asset


def _delete_storage_object(s3_key: str) -> None:
    """Delete an object from S3/R2 storage, or log for dev placeholder."""
    if not settings.AWS_ACCESS_KEY_ID:
        logger.info("Dev mode: pretend deleted storage object %s", s3_key)
        return
    try:
        import boto3
        from botocore.config import Config
        client = boto3.client(
            "s3",
            region_name=settings.AWS_REGION,
            endpoint_url=settings.AWS_ENDPOINT_URL or None,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            config=Config(signature_version="s3v4"),
        )
        client.delete_object(Bucket=settings.AWS_BUCKET_NAME, Key=s3_key)
    except Exception as exc:
        logger.warning("storage deletion failed for s3_key=%s: %s", s3_key, exc)


@router.delete("/assets/{asset_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_asset(
    asset_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Asset).join(Project, Asset.project_id == Project.id)
        .where(Asset.id == asset_id, Project.owner_id == current_user.id)
    )
    asset = result.scalar_one_or_none()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    _delete_storage_object(asset.s3_key)
    await db.delete(asset)

