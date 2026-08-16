import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_version_timeline_diff_and_restore(client: AsyncClient):
    # 1. Auth & Project Setup
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": "version_user@schematic.io", "password": "securepassword123", "name": "Version User"},
    )
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj_res = await client.post(
        "/api/v1/projects/",
        headers=headers,
        json={"name": "Versioned Project"},
    )
    project_id = proj_res.json()["id"]

    # 2. Create Scene (v1)
    scene_config = {
        "template": "linear_pipeline",
        "stages": [{"title": "Stage A", "description": "Alpha"}],
    }
    scene_res = await client.post(
        f"/api/v1/projects/{project_id}/scenes",
        headers=headers,
        json={"template_type": "linear_pipeline", "config_json": scene_config},
    )
    scene_id = scene_res.json()["id"]

    # 3. Update Scene (v2)
    updated_config = {
        "template": "linear_pipeline",
        "stages": [
            {"title": "Stage A", "description": "Alpha modified"},
            {"title": "Stage B", "description": "Beta"},
        ],
    }
    await client.patch(
        f"/api/v1/scenes/{scene_id}",
        headers=headers,
        json={"config_json": updated_config},
    )

    # 4. List versions
    v_res = await client.get(f"/api/v1/scenes/{scene_id}/versions", headers=headers)
    assert v_res.status_code == 200
    versions = v_res.json()
    assert len(versions) == 2
    v1_id = [v for v in versions if v["version_number"] == 1][0]["id"]
    v2_id = [v for v in versions if v["version_number"] == 2][0]["id"]

    # 5. Compare versions
    comp_res = await client.get(
        f"/api/v1/versions/compare?from_id={v1_id}&to_id={v2_id}",
        headers=headers,
    )
    assert comp_res.status_code == 200
    diff = comp_res.json()["diff"]
    assert "Stage B" in diff["added_stages"]

    # 6. Restore version 1 as new draft (v3)
    rest_res = await client.post(f"/api/v1/versions/{v1_id}/restore", headers=headers)
    assert rest_res.status_code == 200
    new_v = rest_res.json()
    assert new_v["version_number"] == 3
