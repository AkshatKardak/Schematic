import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_simulations_flow(client: AsyncClient):
    # Setup
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": "sim_user@schematic.io", "password": "securepassword123", "name": "Sim User"},
    )
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj_res = await client.post("/api/v1/projects/", headers=headers, json={"name": "Sim Project"})
    project_id = proj_res.json()["id"]

    scene_res = await client.post(
        f"/api/v1/projects/{project_id}/scenes",
        headers=headers,
        json={"template_type": "linear_pipeline", "config_json": {"template": "linear_pipeline", "stages": [{"title": "API Request"}]}},
    )
    scene_id = scene_res.json()["id"]

    # 1. Create/Update Simulation definition
    sim_res = await client.post(
        f"/api/v1/scenes/{scene_id}/simulations",
        headers=headers,
        json={
            "name": "Order Checkout Simulation",
            "flow_type": "http",
            "steps_config": [
                {
                    "stage_id": None,
                    "step_index": 0,
                    "action": "http_request",
                    "method": "POST",
                    "path": "/api/v1/orders",
                    "headers": {"Content-Type": "application/json"},
                    "input_payload": {"item_id": 42},
                    "mock_response": {"order_id": "ord_999"},
                    "expected_status": 200,
                    "duration_ms": 150,
                    "success_rate": 1.0,
                }
            ],
        },
    )
    assert sim_res.status_code == 201
    sim_id = sim_res.json()["id"]

    # 2. Run simulation
    run_res = await client.post(f"/api/v1/simulations/{sim_id}/run", headers=headers)
    assert run_res.status_code == 200
    run_data = run_res.json()
    assert run_data["status"] == "completed"
    assert run_data["success"] is True

    # 3. Get results & events
    events_res = await client.get(f"/api/v1/simulations/{sim_id}/events", headers=headers)
    assert events_res.status_code == 200
    events = events_res.json()
    assert len(events) == 1
    assert events[0]["action"] == "http_request"
