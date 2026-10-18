"""Asset upload validation, security, and path-traversal tests."""
import pytest
from httpx import AsyncClient
from app.core.config import settings

VALID_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4"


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


@pytest.mark.asyncio
async def test_upload_file_unauthenticated_returns_401(client: AsyncClient):
    """Assert unauthenticated PUT to upload-file is rejected with 401."""
    resp = await client.put("/api/v1/assets/upload-file/1/test-key/image.png", content=VALID_PNG)
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_upload_file_cross_project_returns_404(client: AsyncClient):
    """Assert user cannot upload to an asset row owned by another user (404)."""
    # User 1 registers and creates an asset slot
    u1_resp = await client.post("/api/v1/auth/register", json={
        "email": "user1_owner@example.com",
        "password": "password123",
        "name": "User 1"
    })
    u1_token = u1_resp.json()["access_token"]
    u1_headers = {"Authorization": f"Bearer {u1_token}"}

    p1 = await client.post("/api/v1/projects/", json={"name": "P1"}, headers=u1_headers)
    p1_id = p1.json()["id"]

    up1 = await client.post(f"/api/v1/projects/{p1_id}/assets/upload-url", json={
        "type": "image",
        "filename": "user1.png"
    }, headers=u1_headers)
    s3_key = up1.json()["s3_key"]

    # User 2 registers and attempts to upload to User 1's s3_key
    u2_resp = await client.post("/api/v1/auth/register", json={
        "email": "user2_attacker@example.com",
        "password": "password123",
        "name": "User 2"
    })
    u2_token = u2_resp.json()["access_token"]
    u2_headers = {"Authorization": f"Bearer {u2_token}"}

    attacker_put = await client.put(
        f"/api/v1/assets/upload-file/{s3_key}",
        content=VALID_PNG,
        headers=u2_headers
    )
    assert attacker_put.status_code == 404


@pytest.mark.asyncio
async def test_upload_file_oversize_body_returns_413(client: AsyncClient, monkeypatch):
    """Assert upload exceeding MAX_UPLOAD_BYTES is aborted and returns 413."""
    # Set a tiny limit for test
    monkeypatch.setattr(settings, "MAX_UPLOAD_BYTES", 64)

    resp = await client.post("/api/v1/auth/register", json={
        "email": "oversize_user@example.com",
        "password": "password123",
        "name": "Oversize User"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects/", json={"name": "Oversize Project"}, headers=headers)
    proj_id = proj.json()["id"]

    up = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "big.png"
    }, headers=headers)
    s3_key = up.json()["s3_key"]

    # Send 500 bytes (greater than 64 bytes limit)
    big_payload = VALID_PNG + (b"\x00" * 400)
    put_resp = await client.put(
        f"/api/v1/assets/upload-file/{s3_key}",
        content=big_payload,
        headers=headers
    )
    assert put_resp.status_code == 413
    assert "exceeds maximum permitted size" in put_resp.json()["detail"]


@pytest.mark.asyncio
async def test_upload_file_wrong_magic_bytes_returns_400(client: AsyncClient):
    """Assert upload with signature mismatch returns 400."""
    resp = await client.post("/api/v1/auth/register", json={
        "email": "magic_user@example.com",
        "password": "password123",
        "name": "Magic User"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects/", json={"name": "Magic Project"}, headers=headers)
    proj_id = proj.json()["id"]

    up = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "fake.png"
    }, headers=headers)
    s3_key = up.json()["s3_key"]

    # Send non-image text bytes
    fake_payload = b"this is raw plain text and not a real image binary"
    put_resp = await client.put(
        f"/api/v1/assets/upload-file/{s3_key}",
        content=fake_payload,
        headers=headers
    )
    assert put_resp.status_code == 400
    assert "signature does not match" in put_resp.json()["detail"]


@pytest.mark.asyncio
async def test_upload_file_path_traversal_returns_400(client: AsyncClient):
    """Assert path traversal attempts return 400."""
    resp = await client.post("/api/v1/auth/register", json={
        "email": "traversal_user@example.com",
        "password": "password123",
        "name": "Traversal User"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Attempting traversal keys
    resp1 = await client.put("/api/v1/assets/upload-file/%2e%2e/etc/passwd", content=VALID_PNG, headers=headers)
    assert resp1.status_code == 400
    assert "traversal detected" in resp1.json()["detail"]

    resp2 = await client.put("/api/v1/assets/upload-file/%2e%2e%2Fetc%2Fshadow", content=VALID_PNG, headers=headers)
    assert resp2.status_code == 400
    assert "traversal detected" in resp2.json()["detail"]


@pytest.mark.asyncio
async def test_upload_file_happy_path_returns_200(client: AsyncClient):
    """Assert valid upload succeeds with 200 and confirms file on disk."""
    resp = await client.post("/api/v1/auth/register", json={
        "email": "happy_uploader@example.com",
        "password": "password123",
        "name": "Happy Uploader"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects/", json={"name": "Happy Project"}, headers=headers)
    proj_id = proj.json()["id"]

    up = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "happy.png"
    }, headers=headers)
    assert up.status_code == 200
    s3_key = up.json()["s3_key"]
    asset_id = up.json()["asset_id"]

    # Upload valid PNG
    put_resp = await client.put(
        f"/api/v1/assets/upload-file/{s3_key}",
        content=VALID_PNG,
        headers=headers
    )
    assert put_resp.status_code == 200
    assert put_resp.json()["status"] == "ok"

    # Confirm asset
    conf = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
    assert conf.status_code == 200
    assert conf.json()["confirmed"] is True

    # Authenticated download succeeds
    dl = await client.get(f"/uploads/{s3_key}", headers=headers)
    assert dl.status_code == 200
    assert dl.content == VALID_PNG


@pytest.mark.asyncio
async def test_confirm_asset_without_upload_returns_404(client: AsyncClient):
    """Fix 5: Confirming an asset whose object was never uploaded returns 404."""
    resp = await client.post("/api/v1/auth/register", json={
        "email": "ghost_uploader@example.com",
        "password": "password123",
        "name": "Ghost Uploader"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects/", json={"name": "Ghost Project"}, headers=headers)
    proj_id = proj.json()["id"]

    up = await client.post(f"/api/v1/projects/{proj_id}/assets/upload-url", json={
        "type": "image",
        "filename": "unuploaded.png"
    }, headers=headers)
    asset_id = up.json()["asset_id"]

    # Attempt to confirm without uploading file to storage
    conf = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
    assert conf.status_code == 404
    assert "has not been uploaded" in conf.json()["detail"]
