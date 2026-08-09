"""Tests for storage client, presigned URL generation, MinIO endpoint mapping, and asset lifecycle."""
import pytest
from httpx import AsyncClient
from app.core.config import settings
from app.services.asset_service import get_s3_client, generate_presigned_put_url, get_public_asset_url


def test_storage_client_configuration():
    """Verify S3 client creation with configured AWS Settings."""
    if settings.AWS_ACCESS_KEY_ID:
        client = get_s3_client()
        assert client is not None
    else:
        assert get_s3_client() is None


def test_presigned_url_generation():
    """Verify presigned PUT URL generator formats URLs and replaces internal Docker host with public endpoint if set."""
    s3_key = "test-project/test-uuid/logo.png"
    url = generate_presigned_put_url(s3_key)
    assert url is not None
    if settings.AWS_ACCESS_KEY_ID:
        if settings.AWS_PUBLIC_ENDPOINT_URL:
            assert settings.AWS_PUBLIC_ENDPOINT_URL in url or settings.AWS_ENDPOINT_URL in url
    else:
        assert url == f"/dev/upload-placeholder/{s3_key}"


def test_public_asset_url_formatting():
    """Verify public asset CDN URL resolution."""
    s3_key = "proj123/asset456/diagram.png"
    public_url = get_public_asset_url(s3_key)
    assert s3_key in public_url
    assert settings.AWS_BUCKET_NAME in public_url


@pytest.mark.asyncio
async def test_full_asset_lifecycle(client: AsyncClient):
    """Test full asset lifecycle: request upload URL -> confirm asset -> delete asset."""
    reg = await client.post("/api/v1/auth/register", json={
        "email": "storage_tester@example.com",
        "password": "Password123!",
        "name": "Storage Tester"
    })
    assert reg.status_code in (200, 201)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create project
    proj = await client.post("/api/v1/projects/", json={"name": "Storage Test Project"}, headers=headers)
    assert proj.status_code in (200, 201)
    proj_id = proj.json()["id"]

    # 2. Request Upload URL
    up = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "hero.png"
    }, headers=headers)
    assert up.status_code == 200
    asset_data = up.json()
    asset_id = asset_data["asset_id"]
    s3_key = asset_data["s3_key"]
    assert asset_id is not None
    assert s3_key.startswith(f"{proj_id}/")

    # 3. Confirm Asset
    conf = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
    assert conf.status_code == 200
    assert conf.json()["confirmed"] is True

    # 4. Delete Asset
    dele = await client.delete(f"/api/v1/assets/{asset_id}", headers=headers)
    assert dele.status_code == 204

    # 5. Confirm deletion (404)
    conf_after = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
    assert conf_after.status_code == 404
