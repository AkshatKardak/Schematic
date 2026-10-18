import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.ai.providers import (
    GeminiProvider,
    GroqProvider,
    TemplateProvider,
    CompositeAIProvider,
)


def test_openapi_has_single_api_prefix_and_no_duplicates():
    """Verify OpenAPI schema does not duplicate routes under /api/v1 and /api."""
    schema = app.openapi()
    paths = list(schema["paths"].keys())

    # No /api/v1 paths should exist in the official OpenAPI specification
    v1_paths = [p for p in paths if p.startswith("/api/v1")]
    assert v1_paths == [], f"Found duplicate /api/v1 paths in OpenAPI: {v1_paths}"

    # Verify all API routes start with /api
    api_paths = [p for p in paths if p.startswith("/api/")]
    assert len(api_paths) > 0, "Expected registered /api/ routes"

    # Ensure no two paths are identical modulo /api prefix
    stripped_paths = [p[4:] if p.startswith("/api") else p for p in paths]
    assert len(stripped_paths) == len(set(stripped_paths)), "Detected duplicate OpenAPI endpoints"


def test_api_v1_redirects_to_api_via_307():
    """Verify that requests to /api/v1/* are transparently 307 redirected to /api/*."""
    client = TestClient(app)

    # 1. GET request without query params
    resp = client.get("/api/v1/projects", follow_redirects=False)
    assert resp.status_code == 307
    assert resp.headers["location"] == "http://testserver/api/projects"

    # 2. GET request preserving query parameters
    resp_query = client.get("/api/v1/projects?limit=10&offset=5", follow_redirects=False)
    assert resp_query.status_code == 307
    assert resp_query.headers["location"] == "http://testserver/api/projects?limit=10&offset=5"

    # 3. POST request 307 preserves method and redirects to /api
    resp_post = client.post("/api/v1/auth/login", json={"email": "nobody@schematic.io", "password": "none"}, follow_redirects=False)
    assert resp_post.status_code == 307
    assert resp_post.headers["location"] == "http://testserver/api/auth/login"


@pytest.mark.asyncio
async def test_ai_provider_used_fallback_contract():
    """Verify that secondary/fallback providers correctly flag used_fallback=True, while primary returns False."""
    template_provider = TemplateProvider()

    # 1. Template provider direct primary call -> used_fallback=False
    res_primary = await template_provider.generate_schematic(
        input_type="text",
        input_payload={"text": "IoT fleet stream processing"},
        options={"visual_style": "modern_dark", "flow_type": "architecture_overview"},
        was_fallback=False,
    )
    assert res_primary.used_fallback is False

    # 2. Template provider fallback call -> used_fallback=True
    res_fallback = await template_provider.generate_schematic(
        input_type="text",
        input_payload={"text": "IoT fleet stream processing"},
        options={"visual_style": "modern_dark", "flow_type": "architecture_overview"},
        was_fallback=True,
    )
    assert res_fallback.used_fallback is True

    # 3. Composite provider falling back to template -> used_fallback MUST be True
    composite = CompositeAIProvider(
        gemini=GeminiProvider(api_key="invalid-mock-gemini-key"),
        groq=GroqProvider(api_key="invalid-mock-groq-key"),
        template=template_provider,
    )
    res_composite = await composite.generate_schematic(
        input_type="text",
        input_payload={"text": "User authentication pipeline with JWT tokens and Redis cache"},
        options={"visual_style": "modern_dark"},
    )
    assert res_composite.used_fallback is True
    assert res_composite.provider_used == "template"
