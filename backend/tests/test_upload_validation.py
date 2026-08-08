"""Asset upload validation tests."""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_upload_url_invalid_asset_type(client: AsyncClient):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "uploader@example.com",
        "password": "password123",
        "name": "Uploader"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects/", json={"name": "Upload Project"}, headers=headers)
    proj_id = proj.json()["id"]

    # Invalid type 'executable'
    invalid_resp = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "executable",
        "filename": "malware.exe"
    }, headers=headers)
    assert invalid_resp.status_code == 400
    assert "Invalid asset type" in invalid_resp.json()["detail"]


@pytest.mark.asyncio
async def test_upload_url_invalid_file_extension(client: AsyncClient):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "uploader2@example.com",
        "password": "password123",
        "name": "Uploader 2"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects/", json={"name": "Upload Project 2"}, headers=headers)
    proj_id = proj.json()["id"]

    # Image type with .exe extension
    invalid_ext = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "script.exe"
    }, headers=headers)
    assert invalid_ext.status_code == 400
    assert "Invalid extension" in invalid_ext.json()["detail"]


@pytest.mark.asyncio
async def test_upload_url_valid_image(client: AsyncClient):
    resp = await client.post("/api/v1/auth/register", json={
        "email": "uploader3@example.com",
        "password": "password123",
        "name": "Uploader 3"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects/", json={"name": "Upload Project 3"}, headers=headers)
    proj_id = proj.json()["id"]

    valid_resp = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "diagram.png"
    }, headers=headers)
    assert valid_resp.status_code == 200
    data = valid_resp.json()
    assert "upload_url" in data
    assert "s3_key" in data
    assert data["s3_key"].startswith(f"{proj_id}/")
