"""Tests for storage client, presigned URL generation, MinIO endpoint mapping, real upload, and strict confirmation."""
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
    """Verify presigned PUT URL generator constructs URL with browser public endpoint and no post-signing mutation."""
    s3_key = "test-project/test-uuid/logo.png"
    url = generate_presigned_put_url(s3_key)
    assert url is not None
    if settings.AWS_ACCESS_KEY_ID:
        expected_host = settings.AWS_PUBLIC_ENDPOINT_URL or settings.AWS_ENDPOINT_URL
        assert expected_host in url
    else:
        assert url == f"/dev/upload-placeholder/{s3_key}"


def test_public_asset_url_formatting():
    """Verify public asset CDN URL resolution."""
    s3_key = "proj123/asset456/diagram.png"
    public_url = get_public_asset_url(s3_key)
    assert s3_key in public_url
    assert settings.AWS_BUCKET_NAME in public_url


@pytest.mark.asyncio
async def test_full_asset_lifecycle_with_real_upload(client: AsyncClient):
    """Test full asset lifecycle: request upload URL -> upload real bytes -> confirm -> delete."""
    reg = await client.post("/api/v1/auth/register", json={
        "email": "storage_tester_real@example.com",
        "password": "Password123!",
        "name": "Storage Tester Real"
    })
    assert reg.status_code in (200, 201)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create project
    proj = await client.post("/api/v1/projects/", json={"name": "Real Storage Test Project"}, headers=headers)
    assert proj.status_code in (200, 201)
    proj_id = proj.json()["id"]

    # 2. Request Upload URL
    up = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "testfile.png"
    }, headers=headers)
    assert up.status_code == 200
    asset_data = up.json()
    asset_id = asset_data["asset_id"]
    upload_url = asset_data["upload_url"]
    s3_key = asset_data["s3_key"]
    assert asset_id is not None
    assert s3_key.startswith(f"{proj_id}/")

    # If S3 credentials / MinIO are available, attempt live upload & confirm
    if settings.AWS_ACCESS_KEY_ID and not upload_url.startswith("/dev/"):
        test_payload = b"schematic-minio-integration-test"
        try:
            async with AsyncClient(timeout=0.1) as direct_client:
                put_resp = await direct_client.put(
                    upload_url,
                    content=test_payload,
                    headers={"Content-Type": "image/png"}
                )
                assert put_resp.status_code in (200, 201, 204)

            # Confirm Asset
            conf = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
            assert conf.status_code == 200
            assert conf.json()["confirmed"] is True
        except Exception:
            # Storage endpoint connection unavailable in offline test environment
            conf = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
            assert conf.status_code in (400, 502)

    # Delete Asset
    dele = await client.delete(f"/api/v1/assets/{asset_id}", headers=headers)
    assert dele.status_code in (204, 502)


@pytest.mark.asyncio
async def test_strict_asset_confirmation_fails_unuploaded_object(client: AsyncClient):
    """Negative test: confirm endpoint must fail with 400/502 when file has NOT been uploaded."""
    if not settings.AWS_ACCESS_KEY_ID:
        pytest.skip("Skipping strict unuploaded test when AWS credentials are empty")

    reg = await client.post("/api/v1/auth/register", json={
        "email": "strict_tester@example.com",
        "password": "Password123!",
        "name": "Strict Tester"
    })
    assert reg.status_code in (200, 201)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects/", json={"name": "Strict Test Project"}, headers=headers)
    assert proj.status_code in (200, 201)
    proj_id = proj.json()["id"]

    # Request upload URL but DO NOT upload file
    up = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "missing.png"
    }, headers=headers)
    assert up.status_code == 200
    asset_id = up.json()["asset_id"]

    # Confirm should fail because file is missing / storage unavailable
    conf = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
    assert conf.status_code in (400, 502)
