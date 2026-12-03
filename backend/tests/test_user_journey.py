"""Comprehensive End-to-End User Journey Test Suite:
Simulates every action a user takes after logging in:
1. Login & Token Verification
2. Profile Fetch (/auth/me)
3. List Projects
4. Create New Project
5. Get Project Details
6. List Project Scenes
7. Create Scene with Config
8. Get Scene Details
9. Check Scene Health Score
10. Update Scene Stages & Config
11. Import Markdown Architecture Spec
12. Upload & Confirm Asset
13. Publish Scene & Generate Public Slug
14. Unauthenticated Public Viewer Access
15. Public Telemetry Event Ingestion
16. Public Viewer Feedback Submission
17. Creator Analytics Dashboard Query
18. Version History Snapshot Inspection
19. Version Rollback / Restore
"""
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.deps import get_db
from app.core.limiter import limiter
from app.main import create_app


@pytest_asyncio.fixture
async def journey_client(db: AsyncSession, monkeypatch):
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
async def test_complete_post_login_user_journey(journey_client: AsyncClient):
    client = journey_client
    # 1. Register & Login
    user_email = "realuser_journey@schematic.io"
    user_pass = "SecurePass123!#"
    user_name = "Chief Architect"

    reg = await client.post(
        "/api/v1/auth/register",
        json={"email": user_email, "password": user_pass, "name": user_name},
    )
    assert reg.status_code == 201

    login = await client.post(
        "/api/v1/auth/login",
        json={"email": user_email, "password": user_pass},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Get Profile (/auth/me)
    me = await client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == user_email
    assert me.json()["name"] == user_name

    # 3. List Projects (Initially empty)
    projects_list = await client.get("/api/v1/projects/", headers=headers)
    assert projects_list.status_code == 200
    initial_count = len(projects_list.json())

    # 4. Create New Project
    create_proj = await client.post(
        "/api/v1/projects/",
        headers=headers,
        json={"name": "Global Payment Processing Core", "description": "3D Explainer for multi-region payment gateway"},
    )
    assert create_proj.status_code == 201
    proj_data = create_proj.json()
    project_id = proj_data["id"]
    assert proj_data["name"] == "Global Payment Processing Core"

    # 5. Get Project Details
    get_proj = await client.get(f"/api/v1/projects/{project_id}", headers=headers)
    assert get_proj.status_code == 200
    assert get_proj.json()["id"] == project_id

    # 6. List Project Scenes (should be empty initially)
    scenes_list = await client.get(f"/api/v1/projects/{project_id}/scenes", headers=headers)
    assert scenes_list.status_code == 200
    assert isinstance(scenes_list.json(), list)

    # 7. Create Scene with Config
    initial_scene_config = {
        "template": "linear_pipeline",
        "stages": [
            {"title": "Edge TLS Ingress", "icon": "shield", "description": "Cloudflare Anycast SSL handshake"},
            {"title": "Kafka Partition Queue", "icon": "layers", "description": "100k events/sec partition stream"},
            {"title": "Ledger Database Cluster", "icon": "database", "description": "ACID multi-region Postgres"},
        ],
        "theme": {"primary": "#4CB8C4", "background": "#0E2238"},
    }

    create_scene = await client.post(
        f"/api/v1/projects/{project_id}/scenes",
        headers=headers,
        json={"template_type": "linear_pipeline", "title": "Payment Flow 3D", "config_json": initial_scene_config},
    )
    assert create_scene.status_code == 201
    scene_data = create_scene.json()
    scene_id = scene_data["id"]
    assert scene_data["status"] == "draft"

    # 8. Get Scene Details
    get_scene = await client.get(f"/api/v1/scenes/{scene_id}", headers=headers)
    assert get_scene.status_code == 200
    assert get_scene.json()["id"] == scene_id

    # 9. Check Scene Health Score
    health = await client.get(f"/api/v1/scenes/{scene_id}/health", headers=headers)
    assert health.status_code == 200
    health_data = health.json()
    assert "score" in health_data

    # 10. Update Scene Stages & Config (auto-creates v2 snapshot)
    updated_config = dict(initial_scene_config)
    updated_config["stages"].append({
        "title": "Webhook Dispatcher",
        "icon": "send",
        "description": "Idempotent merchant callback delivery",
    })

    patch_scene = await client.patch(
        f"/api/v1/scenes/{scene_id}",
        headers=headers,
        json={"title": "Payment Flow 3D (Updated)", "config_json": updated_config},
    )
    assert patch_scene.status_code == 200
    assert patch_scene.json()["title"] == "Payment Flow 3D (Updated)"

    # 11. Import Markdown Architecture Spec
    spec_md = """---
template: linear_pipeline
stages:
  - title: Ingest Gateway
    icon: globe
    description: Public HTTPS endpoint
  - title: Worker Node
    icon: cpu
    description: Asynchronous task executor
theme:
  primary: "#C99A52"
  background: "#08121E"
---
"""
    import_md = await client.post(
        f"/api/v1/scenes/{scene_id}/import-markdown",
        headers=headers,
        json={"content": spec_md},
    )
    assert import_md.status_code == 200
    imported = import_md.json()
    assert len(imported["config_json"]["stages"]) == 2

    # 12. Asset Upload, Store & Confirm
    asset_req = await client.post(
        f"/api/v1/projects/{project_id}/assets/upload-url",
        headers=headers,
        json={"filename": "gateway_icon.png", "type": "icon"},
    )
    assert asset_req.status_code == 200
    asset_info = asset_req.json()
    asset_id = asset_info["asset_id"]
    upload_url = asset_info["upload_url"]

    # Upload local bytes
    put_file = await client.put(
        upload_url,
        content=b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4",
        headers=headers,
    )
    assert put_file.status_code == 200

    # Confirm asset
    confirm_asset = await client.post(f"/api/v1/assets/{asset_id}/confirm", headers=headers)
    assert confirm_asset.status_code == 200
    assert confirm_asset.json()["confirmed"] is True

    # 13. Publish Scene & Generate Public Slug
    publish_res = await client.post(f"/api/v1/scenes/{scene_id}/publish", headers=headers)
    assert publish_res.status_code == 200
    published = publish_res.json()
    assert published["status"] == "published"
    share_slug = published["share_slug"]
    assert share_slug is not None

    # 14. Unauthenticated Public Viewer Access
    public_scene = await client.get(f"/api/v1/public/scenes/{share_slug}")
    assert public_scene.status_code == 200
    assert public_scene.json()["share_slug"] == share_slug

    # 15. Public Telemetry Event Ingestion
    view_ev = await client.post(
        f"/api/v1/public/scenes/{share_slug}/events",
        json={"event_type": "view", "session_id": "viewer-session-abc"},
    )
    assert view_ev.status_code == 202

    stage_ev = await client.post(
        f"/api/v1/public/scenes/{share_slug}/events",
        json={"event_type": "stage_reached", "stage_index": 0, "session_id": "viewer-session-abc"},
    )
    assert stage_ev.status_code == 202

    scroll_ev = await client.post(
        f"/api/v1/public/scenes/{share_slug}/events",
        json={"event_type": "scroll_complete", "session_id": "viewer-session-abc"},
    )
    assert scroll_ev.status_code == 202

    # 16. Public Viewer Feedback Submission
    feedback_res = await client.post(
        f"/api/v1/public/scenes/{share_slug}/feedback",
        json={
            "session_id": "viewer-session-abc",
            "rating": "useful",
            "comment": "Crystal clear 3D architecture walkthrough!",
        },
    )
    assert feedback_res.status_code == 201

    # 17. Creator Analytics Dashboard Query
    analytics = await client.get(f"/api/v1/scenes/{scene_id}/analytics", headers=headers)
    assert analytics.status_code == 200
    analytics_data = analytics.json()
    assert analytics_data["view_count"] >= 1

    # 18. Version History Snapshot Inspection
    versions = await client.get(f"/api/v1/scenes/{scene_id}/versions", headers=headers)
    assert versions.status_code == 200
    version_list = versions.json()
    assert len(version_list) >= 1
    v1_id = version_list[-1]["id"]

    # 19. Version Rollback / Restore
    rollback = await client.post(
        f"/api/v1/scenes/{scene_id}/versions/{v1_id}/rollback",
        headers=headers,
    )
    assert rollback.status_code == 200
    assert rollback.json()["version_number"] >= 1
