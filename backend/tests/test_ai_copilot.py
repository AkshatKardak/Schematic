"""Tests for Fix 6: Conversational 3D Copilot grounded in analysis facts."""
import pytest
from unittest.mock import AsyncMock, MagicMock
from httpx import AsyncClient

from app.services.ai.copilot import (
    answer_copilot_query,
    extract_highlight_node_ids,
    generate_deterministic_answer,
    format_grounded_copilot_prompt,
)


@pytest.fixture
def sample_linear_stages():
    return [
        {"id": "ingress_1", "title": "Client Ingress", "icon": "shield", "redundancy": 1},
        {"id": "gateway_2", "title": "API Gateway", "icon": "server", "redundancy": 1},
        {"id": "db_3", "title": "Postgres Primary", "icon": "database", "redundancy": 1},
    ]


@pytest.fixture
def sample_linear_connections():
    return [
        {"source_id": "ingress_1", "target_id": "gateway_2", "protocol": "https", "encrypted": True},
        {"source_id": "gateway_2", "target_id": "db_3", "protocol": "sql", "encrypted": True},
    ]


@pytest.mark.asyncio
async def test_copilot_grounded_in_analysis_facts_and_node_ids_from_analysis(
    sample_linear_stages, sample_linear_connections
):
    """
    Asserts:
    1. Provider prompt is grounded in structured facts from analyze_architecture.
    2. Model output is used when provider succeeds.
    3. highlight_node_ids are strictly sourced from analysis facts, not the model.
    4. used_fallback is False on success.
    """
    mock_provider = MagicMock()
    mock_provider.generate_text = AsyncMock(
        return_value=(
            "The **API Gateway** is a single point of failure with no failover redundancy. "
            "Downstream queries to **Postgres Primary** will halt if this node crashes.",
            "gemini",
            False,
        )
    )

    query = "Where is the single point of failure in this pipeline?"
    result = await answer_copilot_query(
        query=query,
        stages=sample_linear_stages,
        connections=sample_linear_connections,
        provider=mock_provider,
    )

    assert mock_provider.generate_text.called
    call_args = mock_provider.generate_text.call_args[0]
    sys_instruction, user_prompt = call_args[0], call_args[1]

    # Verify prompt grounding in analysis facts
    assert "ONLY the supplied analysis facts" in sys_instruction
    assert "Cite relevant node titles in bold" in sys_instruction
    assert "ANALYSIS FACTS:" in user_prompt
    assert "API Gateway" in user_prompt
    assert "Single Points of Failure (SPOFs):" in user_prompt
    assert query in user_prompt

    # Verify response structure and provenance
    assert "The **API Gateway** is a single point of failure" in result["answer"]
    assert result["used_fallback"] is False
    assert result["query"] == query

    # CRITICAL: highlight_node_ids MUST come from deterministic analysis facts (gateway_2 is articulation point)
    assert "gateway_2" in result["highlight_node_ids"]
    assert result["analysis_summary"]["spof_count"] >= 1
    assert "reliability_score" in result["analysis_summary"]


@pytest.mark.asyncio
async def test_copilot_deterministic_fallback_when_llm_fails(
    sample_linear_stages, sample_linear_connections
):
    """
    Asserts:
    1. When LLM provider fails, system seamlessly falls back to deterministic analysis answer.
    2. used_fallback is True.
    3. highlight_node_ids remain accurately extracted from analysis.
    """
    failing_provider = MagicMock()
    failing_provider.generate_text = AsyncMock(side_effect=RuntimeError("Quota exceeded or offline"))

    query = "What are the single points of failure?"
    result = await answer_copilot_query(
        query=query,
        stages=sample_linear_stages,
        connections=sample_linear_connections,
        provider=failing_provider,
    )

    assert result["used_fallback"] is True
    assert "🚨 **Single Point of Failure (SPOF) Identified:**" in result["answer"]
    assert "**API Gateway**" in result["answer"]
    assert "gateway_2" in result["highlight_node_ids"]
    assert result["analysis_summary"]["spof_count"] >= 1


@pytest.mark.asyncio
async def test_copilot_deterministic_fallback_no_llm_key(monkeypatch, sample_linear_stages):
    """When no LLM keys are configured, deterministic branch is used with used_fallback=True."""
    from app.core import config
    monkeypatch.setattr(config.settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(config.settings, "GROQ_API_KEY", "")

    query = "Are there any bottlenecks?"
    result = await answer_copilot_query(
        query=query,
        stages=sample_linear_stages,
    )

    assert result["used_fallback"] is True
    assert "bottleneck" in result["answer"].lower() or "health score" in result["answer"].lower()
    assert isinstance(result["highlight_node_ids"], list)


@pytest.mark.asyncio
async def test_copilot_api_endpoint_auth_and_response_shape(client: AsyncClient, sample_linear_stages):
    """Assert /api/v1/ai/query-copilot enforces auth and delivers correct response shape."""
    # 1. Unauthenticated request must return 401
    unauth_res = await client.post(
        "/api/v1/ai/query-copilot",
        json={"query": "Explain failure points", "stages": sample_linear_stages},
    )
    assert unauth_res.status_code == 401

    # 2. Authenticated request returns 200 with all expected fields
    reg = await client.post("/api/v1/auth/register", json={
        "email": "copilot_user@example.com",
        "password": "Password123!",
        "name": "Copilot User",
    })
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = await client.post(
        "/api/v1/ai/query-copilot",
        headers=headers,
        json={"query": "Where is the single point of failure?", "stages": sample_linear_stages},
    )
    assert res.status_code == 200
    data = res.json()

    assert "query" in data
    assert "answer" in data
    assert "highlight_node_ids" in data
    assert "used_fallback" in data
    assert "analysis_summary" in data
    assert "spof_count" in data["analysis_summary"]
    assert "reliability_score" in data["analysis_summary"]
