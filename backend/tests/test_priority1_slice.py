import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.deps import get_db
from app.core.limiter import limiter
from app.main import create_app


@pytest_asyncio.fixture
async def analytics_enabled_client(db: AsyncSession, monkeypatch):
    monkeypatch.setattr(settings, "ENABLE_ANALYTICS_API", True)
    test_app = create_app()
    limiter.enabled = False
    test_app.dependency_overrides[get_db] = lambda: db
    async with AsyncClient(
        transport=ASGITransport(app=test_app), base_url="http://test", follow_redirects=True
    ) as ac:
        yield ac
    test_app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_full_priority1_vertical_slice(analytics_enabled_client: AsyncClient):
    client = analytics_enabled_client
    # 1. Register
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": "slice_user@schematic.io", "password": "securepassword123", "name": "Slice Test User"},
    )
    assert reg_res.status_code == 201
    tokens = reg_res.json()
    assert "access_token" in tokens
    assert "refresh_token" in tokens

    # 2. Login
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "slice_user@schematic.io", "password": "securepassword123"},
    )
    assert login_res.status_code == 200
    access_token = login_res.json()["access_token"]
    refresh_token = login_res.json()["refresh_token"]

    headers = {"Authorization": f"Bearer {access_token}"}

    # 3. Refresh token rotation
    ref_res = await client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert ref_res.status_code == 200
    new_access_token = ref_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {new_access_token}"}

    # 4. /auth/me
    me_res = await client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "slice_user@schematic.io"

    # 5. Project CRUD
    proj_res = await client.post(
        "/api/v1/projects/",
        headers=headers,
        json={"name": "Vertical Slice Project", "description": "Testing full end-to-end slice"},
    )
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    patch_proj = await client.patch(
        f"/api/v1/projects/{project_id}",
        headers=headers,
        json={"description": "Updated description"},
    )
    assert patch_proj.status_code == 200
    assert patch_proj.json()["description"] == "Updated description"

    # 6. Scene Creation & Versioning
    scene_config = {
        "template": "linear_pipeline",
        "stages": [
            {"title": "Stage 1: Order", "icon": "cart", "description": "Order submitted"},
            {"title": "Stage 2: Pack", "icon": "box", "description": "Item packed"},
            {"title": "Stage 3: Ship", "icon": "truck", "description": "Item shipped"},
        ],
        "theme": {"primary": "#A67C3D", "background": "#0E2238"},
    }

    scene_res = await client.post(
        f"/api/v1/projects/{project_id}/scenes",
        headers=headers,
        json={"template_type": "linear_pipeline", "config_json": scene_config},
    )
    assert scene_res.status_code == 201
    scene = scene_res.json()
    scene_id = scene["id"]

    # Verify initial version snapshot (v1)
    ver_res = await client.get(f"/api/v1/scenes/{scene_id}/versions", headers=headers)
    assert ver_res.status_code == 200
    versions = ver_res.json()
    assert len(versions) == 1
    assert versions[0]["version_number"] == 1

    # Update scene config and verify versioning auto-trigger (v2)
    updated_config = dict(scene_config)
    updated_config["stages"].append({"title": "Stage 4: Delivered", "icon": "check", "description": "Order delivered"})

    patch_scene = await client.patch(
        f"/api/v1/scenes/{scene_id}",
        headers=headers,
        json={"config_json": updated_config},
    )
    assert patch_scene.status_code == 200

    ver_res2 = await client.get(f"/api/v1/scenes/{scene_id}/versions", headers=headers)
    assert ver_res2.status_code == 200
    assert len(ver_res2.json()) == 2
    assert ver_res2.json()[0]["version_number"] == 2

    # 7. Publish Flow & Public Unauthenticated Access
    pub_res = await client.post(f"/api/v1/scenes/{scene_id}/publish", headers=headers)
    assert pub_res.status_code == 200
    published_scene = pub_res.json()
    assert published_scene["status"] == "published"
    share_slug = published_scene["share_slug"]
    assert share_slug is not None

    # Unauthenticated fetch of public scene via share_slug
    public_res = await client.get(f"/api/v1/public/scenes/{share_slug}")
    assert public_res.status_code == 200
    assert public_res.json()["share_slug"] == share_slug

    # 8. Viewer Event Logging & Analytics Dashboard
    event_res = await client.post(
        f"/api/v1/public/scenes/{share_slug}/events",
        json={"event_type": "view", "session_id": "test-session-123"},
    )
    assert event_res.status_code == 202

    event_stage_res = await client.post(
        f"/api/v1/public/scenes/{share_slug}/events",
        json={"event_type": "stage_reached", "stage_index": 0, "session_id": "test-session-123"},
    )
    assert event_stage_res.status_code == 202

    event_complete_res = await client.post(
        f"/api/v1/public/scenes/{share_slug}/events",
        json={"event_type": "scroll_complete", "session_id": "test-session-123"},
    )
    assert event_complete_res.status_code == 202

    # Check analytics endpoint
    analytics_res = await client.get(f"/api/v1/scenes/{scene_id}/analytics", headers=headers)
    assert analytics_res.status_code == 200
    analytics_data = analytics_res.json()
    assert analytics_data["view_count"] == 1
    assert analytics_data["scroll_complete_rate"] == 1.0

    # 9. Markdown Import Pipeline
    md_content = """---
template: linear_pipeline
stages:
  - title: Ingest Markdown
    icon: code
    description: Parse markdown documentation
  - title: Render Scene
    icon: eye
    description: Stream R3F spatial components
theme:
  primary: "#4CB8C4"
  background: "#0E2238"
---
"""
    import_res = await client.post(
        f"/api/v1/scenes/{scene_id}/import-markdown",
        headers=headers,
        json={"content": md_content},
    )
    assert import_res.status_code == 200
    imported_scene = import_res.json()
    assert len(imported_scene["config_json"]["stages"]) == 2

    # 10. Asset Upload & Delete
    asset_req = await client.post(
        f"/api/v1/projects/{project_id}/assets/upload-url",
        headers=headers,
        json={"filename": "hero_model.png", "type": "image"},
    )
    assert asset_req.status_code == 200
    asset_req_data = asset_req.json()
    asset_id = asset_req_data["asset_id"]
    upload_url = asset_req_data["upload_url"]

    # Direct upload
    put_res = await client.put(
        upload_url,
        content=b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4",
        headers=headers,
    )
    assert put_res.status_code == 200

    confirm_res = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
    assert confirm_res.status_code == 200

    delete_asset_res = await client.delete(f"/api/v1/assets/{asset_id}", headers=headers)
    assert delete_asset_res.status_code == 204

