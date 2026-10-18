import os
import uuid
import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.config import settings
from app.core.deps import get_db, get_current_user
from app.models.user import User
from app.models.project import Project
from app.models.asset import Asset
from app.schemas.asset import AssetUploadRequest, AssetUploadResponse, AssetOut
from app.services.asset_service import (
    generate_presigned_put_url,
    delete_asset_object_and_record,
    verify_object_exists,
    get_upload_path,
    validate_magic_bytes,
)

logger = logging.getLogger(__name__)
router = APIRouter()

ALLOWED_ASSET_TYPES = {"icon", "image", "video", "audio"}
ALLOWED_EXTENSIONS = {
    "icon": {".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif"},
    "image": {".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif"},
    "video": {".mp4", ".webm"},
    "audio": {".mp3", ".wav", ".ogg", ".m4a"},
}


@router.put("/assets/upload-file/{s3_key:path}")
async def upload_asset_file(
    s3_key: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Direct local file upload handler with authentication, ownership, size limit, magic byte validation, and path traversal protection."""
    path = get_upload_path(s3_key)

    # 1. Verify the uploaded asset belongs to a project the user owns
    result = await db.execute(
        select(Asset, Project).join(Project, Asset.project_id == Project.id)
        .where(Asset.s3_key == s3_key, Project.owner_id == current_user.id)
    )
    row = result.first()
    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Asset not found or access denied",
        )
    asset, project = row

    # 2. Check Content-Length header early if available
    max_bytes = getattr(settings, "MAX_UPLOAD_BYTES", 25 * 1024 * 1024)
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > max_bytes:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail=f"Upload exceeds maximum permitted size of {max_bytes} bytes",
                )
        except ValueError:
            pass

    # 3. Stream body, validate size and magic bytes without reading whole body into memory
    path.parent.mkdir(parents=True, exist_ok=True)
    temp_path = path.with_suffix(path.suffix + f".tmp.{uuid.uuid4().hex}")
    total_bytes = 0
    header_bytes = b""
    header_checked = False

    try:
        with open(temp_path, "wb") as f:
            async for chunk in request.stream():
                if not chunk:
                    continue
                total_bytes += len(chunk)
                if total_bytes > max_bytes:
                    raise HTTPException(
                        status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                        detail=f"Upload exceeds maximum permitted size of {max_bytes} bytes",
                    )
                if not header_checked:
                    header_bytes += chunk
                    if len(header_bytes) >= 512:
                        if not validate_magic_bytes(header_bytes, asset.type):
                            raise HTTPException(
                                status_code=status.HTTP_400_BAD_REQUEST,
                                detail=f"Invalid file content: signature does not match allowed asset type '{asset.type}'",
                            )
                        header_checked = True
                f.write(chunk)

        if total_bytes == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Upload body cannot be empty",
            )

        if not header_checked:
            if not validate_magic_bytes(header_bytes, asset.type):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid file content: signature does not match allowed asset type '{asset.type}'",
                )

        if temp_path.exists():
            temp_path.replace(path)
    except Exception:
        if temp_path.exists():
            try:
                temp_path.unlink()
            except Exception:
                pass
        raise

    return {"status": "ok", "s3_key": s3_key}


@router.post("/projects/{project_id}/assets/upload-url", response_model=AssetUploadResponse)
async def request_upload_url(
    project_id: str,
    body: AssetUploadRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    try:
        pid = int(project_id)
    except (ValueError, TypeError):
        raise HTTPException(status_code=404, detail="Project not found")

    result = await db.execute(select(Project).where(Project.id == pid, Project.owner_id == current_user.id))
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

    s3_key = f"{pid}/{uuid.uuid4().hex}/{clean_filename}"
    asset = Asset(project_id=pid, type=body.type, s3_key=s3_key, confirmed=False)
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

    # Enforce object existence on storage
    if not asset.s3_key or not await verify_object_exists(asset.s3_key):
        raise HTTPException(status_code=404, detail="Asset file has not been uploaded to storage")

    asset.confirmed = True
    await db.flush()
    return asset


@router.get("/assets/{asset_id}/download")
async def download_asset_by_id(
    asset_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Authenticated asset download endpoint by asset ID."""
    result = await db.execute(
        select(Asset, Project).join(Project, Asset.project_id == Project.id)
        .where(Asset.id == asset_id, Project.owner_id == current_user.id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Asset not found")
    asset, project = row

    if not asset.confirmed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Asset has not been confirmed",
        )

    path = get_upload_path(asset.s3_key)
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Asset file not found on disk")

    return FileResponse(path, filename=path.name)


@router.get("/assets/download/{s3_key:path}")
@router.get("/uploads/{s3_key:path}")
async def download_asset_by_key(
    s3_key: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Authenticated asset download endpoint by S3 key."""
    path = get_upload_path(s3_key)

    result = await db.execute(
        select(Asset, Project).join(Project, Asset.project_id == Project.id)
        .where(Asset.s3_key == s3_key, Project.owner_id == current_user.id)
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Asset not found")
    asset, project = row

    if not asset.confirmed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Asset has not been confirmed",
        )

    if not path.is_file():
        raise HTTPException(status_code=404, detail="Asset file not found on disk")

    return FileResponse(path, filename=path.name)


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
