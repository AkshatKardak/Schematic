from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class AssetUploadRequest(BaseModel):
    type: str  # icon | image | video
    filename: str


class AssetUploadResponse(BaseModel):
    asset_id: str
    upload_url: str
    s3_key: str


class AssetOut(BaseModel):
    model_config = {"from_attributes": True}
    id: str
    project_id: int | str
    type: str
    s3_key: Optional[str]
    confirmed: bool
    uploaded_at: datetime


# Aliases — __init__.py exports these names
AssetResponse = AssetOut
UploadUrlRequest = AssetUploadRequest
UploadUrlResponse = AssetUploadResponse
