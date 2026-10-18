"""Tests for local storage, direct upload URL generation, upload lifecycle, and asset management."""
import pytest
from httpx import AsyncClient
from app.core.config import settings
from app.services.asset_service import generate_presigned_put_url, get_public_asset_url, get_upload_path


def test_upload_url_generation():
    """Verify local upload URL generation."""
    s3_key = "test-project/test-uuid/logo.png"
    url = generate_presigned_put_url(s3_key)
    assert url == f"/api/v1/assets/upload-file/{s3_key}"


def test_public_asset_url_formatting():
    """Verify public asset URL resolution."""
    s3_key = "proj123/asset456/diagram.png"
    public_url = get_public_asset_url(s3_key)
    assert s3_key in public_url
    assert public_url == f"/uploads/{s3_key}"


@pytest.mark.asyncio
async def test_full_asset_lifecycle_with_real_upload(client: AsyncClient):
    """Test full asset lifecycle: request upload URL -> upload real bytes -> confirm -> delete."""
    reg = await client.post("/api/v1/auth/register", json={
        "email": "storage_tester_local@example.com",
        "password": "Password123!",
        "name": "Storage Tester Local"
    })
    assert reg.status_code in (200, 201)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Create project
    proj = await client.post("/api/v1/projects/", json={"name": "Local Storage Test Project"}, headers=headers)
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

    # 3. Direct upload bytes via local endpoint
    test_payload = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"
    put_resp = await client.put(upload_url, content=test_payload, headers=headers)
    assert put_resp.status_code == 200

    # 4. Confirm Asset
    conf = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
    assert conf.status_code == 200
    assert conf.json()["confirmed"] is True

    # 5. Download Confirmed Asset (authenticated)
    dl_resp = await client.get(f"/uploads/{s3_key}", headers=headers)
    assert dl_resp.status_code == 200
    assert dl_resp.content == test_payload

    # 6. Delete Asset
    dele = await client.delete(f"/api/v1/assets/{asset_id}", headers=headers)
    assert dele.status_code == 204

