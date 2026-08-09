import logging
import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.asset import Asset
from app.schemas.asset import AssetUploadRequest, AssetUploadResponse, AssetOut
from app.services.asset_service import (
    generate_presigned_put_url,
    delete_asset_object_and_record,
    get_s3_client,
)
from app.core.config import settings

logger = logging.getLogger(__name__)
router = APIRouter()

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

    upload_url = generate_presigned_put_url(s3_key)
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

    # Optionally verify object existence if S3 credentials are available
    if settings.AWS_ACCESS_KEY_ID:
        try:
            client = get_s3_client()
            if client and asset.s3_key:
                client.head_object(Bucket=settings.AWS_BUCKET_NAME, Key=asset.s3_key)
        except Exception as exc:
            logger.warning("Storage head_object check before confirm for s3_key=%s: %s", asset.s3_key, exc)

    asset.confirmed = True
    await db.flush()
    return asset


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

    await delete_asset_object_and_record(db, asset)
