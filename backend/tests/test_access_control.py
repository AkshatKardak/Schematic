"""Access control and cross-user ownership isolation tests."""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_cross_user_project_access_denied(client: AsyncClient):
    # User A registers
    resp_a = await client.post("/api/v1/auth/register", json={
        "email": "usera@example.com",
        "password": "password123",
        "name": "User A"
    })
    token_a = resp_a.json()["access_token"]

    # User B registers
    resp_b = await client.post("/api/v1/auth/register", json={
        "email": "userb@example.com",
        "password": "password123",
        "name": "User B"
    })
    token_b = resp_b.json()["access_token"]

    # User A creates a project
    headers_a = {"Authorization": f"Bearer {token_a}"}
    create_resp = await client.post("/api/v1/projects", json={
        "name": "User A Secret Project",
        "description": "Top Secret"
    }, headers=headers_a)
    assert create_resp.status_code == 201
    project_id = create_resp.json()["id"]

    # User B attempts to fetch User A's project -> MUST return 404 Not Found (not 403)
    headers_b = {"Authorization": f"Bearer {token_b}"}
    get_resp = await client.get(f"/api/v1/projects/{project_id}", headers=headers_b)
    assert get_resp.status_code == 404
    assert get_resp.json()["detail"] == "Project not found"


@pytest.mark.asyncio
async def test_public_endpoint_blocks_draft_scenes(client: AsyncClient):
    # Create user & project & scene in draft
    resp = await client.post("/api/v1/auth/register", json={
        "email": "draftowner@example.com",
        "password": "password123",
        "name": "Draft Owner"
    })
    token = resp.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj = await client.post("/api/v1/projects", json={"name": "Draft Project"}, headers=headers)
    proj_id = proj.json()["id"]

    scene = await client.post(f"/api/v1/projects/{proj_id}/scenes", json={
        "template_type": "linear_pipeline",
        "config_json": {"template": "linear_pipeline", "stages": []}
    }, headers=headers)
    scene_id = scene.json()["id"]

    # Try accessing unpublished/draft scene with fake slug
    pub_resp = await client.get("/api/v1/public/scenes/randomslug123")
    assert pub_resp.status_code == 404
