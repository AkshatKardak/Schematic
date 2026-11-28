import pytest
from httpx import AsyncClient
from app.core.telemetry import get_tracer
from app.core.metrics import record_ai_request, record_ai_fallback


@pytest.mark.asyncio
async def test_metrics_endpoint_returns_prometheus_data(client: AsyncClient):
    # Record test metrics
    record_ai_request(fmt="natural_language", provider="gemini", status="completed", duration=1.23)
    record_ai_fallback(attempted="gemini", fallback="groq", reason="rate_limit_429")

    # Make request to generate request duration metrics
    health_res = await client.get("/health")
    assert health_res.status_code == 200

    # Fetch /metrics
    res = await client.get("/metrics")
    assert res.status_code == 200
    assert "text/plain" in res.headers.get("content-type", "")
    body = res.text

    # Assert required metrics are present in Prometheus exposition
    assert "http_request_duration_seconds" in body
    assert "ai_fallback_rate" in body
    assert "ai_generation_duration_seconds" in body
    assert "websocket_connections_active" in body


@pytest.mark.asyncio
async def test_opentelemetry_tracer_creates_spans():
    tracer = get_tracer("test_service")
    with tracer.start_as_current_span("test_span") as span:
        assert span is not None
        span.set_attribute("test.attribute", "value")


@pytest.mark.asyncio
async def test_background_generation_queue_dispatch(client: AsyncClient):
    # 1. Register & create project
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={"email": "queue_user@schematic.io", "password": "securepassword123", "name": "Queue User"},
    )
    assert reg_res.status_code == 201
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    proj_res = await client.post(
        "/api/v1/projects/",
        headers=headers,
        json={"name": "Queue Project", "description": "Testing background queue"},
    )
    assert proj_res.status_code == 201
    project_id = proj_res.json()["id"]

    # 2. Request AI generation with background=True
    gen_res = await client.post(
        "/api/v1/ai/generations?background=true",
        headers=headers,
        json={
            "project_id": project_id,
            "input_type": "swagger",
            "input_payload": {"content": "openapi: 3.0.0\ninfo:\n  title: Background Test API"},
            "options": {"visual_style": "blueprint", "run_in_background": True},
        },
    )
    assert gen_res.status_code == 202
    gen_data = gen_res.json()
    assert gen_data["status"] in ("pending", "completed")
    job_id = gen_data["id"]

    # 3. Poll generation endpoint
    poll_res = await client.get(f"/api/v1/ai/generations/{job_id}", headers=headers)
    assert poll_res.status_code == 200
    poll_data = poll_res.json()
    assert poll_data["id"] == job_id

    # Allow background in-process queue task to complete cleanly
    import asyncio
    await asyncio.sleep(0.5)
