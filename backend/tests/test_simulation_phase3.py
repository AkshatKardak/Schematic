import pytest
from httpx import AsyncClient

from app.schemas.simulation import SimulationMode
from app.services.simulation_service import execute_simulation_run


@pytest.mark.asyncio
async def test_simulation_run_carries_explicit_mode(client: AsyncClient):
    # Setup
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": "mode_user@schematic.io", "password": "securepassword123", "name": "Mode User"},
    )
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj_res = await client.post("/api/v1/projects/", headers=headers, json={"name": "Mode Project"})
    project_id = proj_res.json()["id"]

    scene_res = await client.post(
        f"/api/v1/projects/{project_id}/scenes",
        headers=headers,
        json={"template_type": "linear_pipeline", "config_json": {"template": "linear_pipeline", "stages": [{"title": "Stage 1"}]}},
    )
    scene_id = scene_res.json()["id"]

    # Create simulation
    sim_res = await client.post(
        f"/api/v1/scenes/{scene_id}/simulations",
        headers=headers,
        json={
            "name": "Declared Mode Sim",
            "flow_type": "http",
            "steps_config": [
                {
                    "step_index": 0,
                    "action": "http_request",
                    "method": "GET",
                    "path": "/api/v1/status",
                    "headers": {"Content-Type": "application/json"},
                    "expected_status": 200,
                    "duration_ms": 100,
                }
            ],
        },
    )
    sim_id = sim_res.json()["id"]

    # Run simulation
    run_res = await client.post(f"/api/v1/simulations/{sim_id}/run", headers=headers)
    assert run_res.status_code == 200
    run_data = run_res.json()

    # Assert explicit mode
    assert run_data["mode"] == "declared"
    assert run_data["summary"]["mode"] == "declared"
    assert run_data["status"] == "completed"
    assert run_data["success"] is True


@pytest.mark.asyncio
async def test_replay_mode_raises_not_implemented():
    class DummySimDef:
        id = "dummy-sim-id"
        scene_id = "dummy-scene-id"
        steps_config = []

    with pytest.raises(NotImplementedError, match="Trace replay"):
        await execute_simulation_run(
            db=None,  # type: ignore
            simulation_def=DummySimDef(),  # type: ignore
            user_id=1,
            mode=SimulationMode.REPLAY,
        )


def test_no_fabricated_bearer_tokens_in_source():
    from pathlib import Path
    token_pattern = "Bearer " + "eyJ"
    matched_files = []
    for root in [Path("app"), Path("../frontend/src")]:
        if root.exists():
            for p in root.rglob("*"):
                if p.is_file() and p.suffix in [".py", ".ts", ".tsx"]:
                    content = p.read_text(encoding="utf-8", errors="ignore")
                    if token_pattern in content:
                        matched_files.append(str(p))
    assert not matched_files, f"Fabricated bearer tokens found in: {matched_files}"
