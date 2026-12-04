"""Tests for AI provider retry behavior, status gating, redaction, and fallback routing."""

import json
import logging
import pytest
from unittest.mock import AsyncMock, MagicMock, patch
import httpx

from app.core.config import settings
from app.services.ai.providers import (
    GeminiProvider,
    GroqProvider,
    CompositeAIProvider,
    is_retryable_status,
    _redact,
)


def test_is_retryable_status_truth_table():
    """Validates that only 429 and 5xx are retryable; 400 and 404 must never retry."""
    # Success & redirects: not retryable
    assert is_retryable_status(200) is False
    assert is_retryable_status(201) is False
    assert is_retryable_status(307) is False

    # Client errors (deterministic failures): not retryable
    assert is_retryable_status(400) is False
    assert is_retryable_status(401) is False
    assert is_retryable_status(403) is False
    assert is_retryable_status(404) is False
    assert is_retryable_status(422) is False

    # Rate limiting: MUST retry
    assert is_retryable_status(429) is True

    # Server errors (transient infrastructure issues): MUST retry
    assert is_retryable_status(500) is True
    assert is_retryable_status(502) is True
    assert is_retryable_status(503) is True
    assert is_retryable_status(504) is True


def test_redact_helper_removes_sensitive_keys():
    """Ensures API keys are masked in URLs, Bearer headers, and Google AI Studio key strings."""
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=AIzaSyD-secret1234567890abcdefghijklmn"
    redacted_url = _redact(url)
    assert "AIzaSyD-secret1234567890abcdefghijklmn" not in redacted_url
    assert "key=***" in redacted_url

    bearer = "Bearer gsk_abcdef1234567890"
    assert "gsk_abcdef1234567890" not in _redact(bearer)
    assert "Bearer ***" in _redact(bearer)

    # Empty string safety
    assert _redact("") == ""


@pytest.mark.asyncio
async def test_gemini_404_not_retried_and_falls_through_to_groq():
    """A 404 (e.g. decommissioned model) must fail immediately on 1 attempt with no sleep, then fall through to Groq."""
    secret_key = "AIzaSyD_fake_gemini_test_key_for_redaction_1234"
    gemini = GeminiProvider(api_key=secret_key)
    groq = GroqProvider(api_key="gsk_fake_groq_test_key")

    # Mock 404 response for Gemini
    mock_resp_404 = MagicMock(spec=httpx.Response)
    mock_resp_404.status_code = 404
    mock_resp_404.is_error = True
    mock_resp_404.text = '{"error": {"code": 404, "message": "models/gemini-2.5-flash is not found"}}'
    req_404 = httpx.Request("POST", f"https://generativelanguage.googleapis.com/v1beta/models/retired:generateContent?key={secret_key}")
    mock_resp_404.raise_for_status.side_effect = httpx.HTTPStatusError("Not Found", request=req_404, response=mock_resp_404)

    client_instance = AsyncMock()
    client_instance.post = AsyncMock(return_value=mock_resp_404)

    mock_cm = MagicMock()
    mock_cm.__aenter__.return_value = client_instance
    mock_cm.__aexit__.return_value = None

    composite = CompositeAIProvider(gemini=gemini, groq=groq)

    # Mock Groq succeeding
    valid_groq_payload = {
        "title": "Groq Fallback Architecture",
        "description": "Synthesized after Gemini 404",
        "confidence_score": 0.95,
        "assumptions": [],
        "warnings": [],
        "scenes": [{
            "title": "Flow",
            "stages": [{
                "title": "Ingress",
                "type": "gateway",
                "description": "Envoy proxy",
                "nodes": [{"id": "gw", "label": "Envoy Ingress Gateway", "type": "gateway"}],
                "connections": [],
                "source_references": [],
            }],
        }],
    }

    groq_resp = MagicMock(spec=httpx.Response)
    groq_resp.status_code = 200
    groq_resp.is_error = False
    groq_resp.json.return_value = {
        "choices": [{"message": {"content": json.dumps(valid_groq_payload)}}]
    }
    groq_resp.raise_for_status = MagicMock()

    groq_client = AsyncMock()
    groq_client.post = AsyncMock(return_value=groq_resp)
    groq_cm = MagicMock()
    groq_cm.__aenter__.return_value = groq_client
    groq_cm.__aexit__.return_value = None

    sleep_mock = AsyncMock()

    with patch.object(settings, "GEMINI_API_KEY", secret_key), \
         patch.object(settings, "GROQ_API_KEY", "gsk_fake_groq_test_key"), \
         patch.object(settings, "AI_MAX_RETRIES", 3), \
         patch("asyncio.sleep", sleep_mock):

        # First call uses Gemini client (returns 404), second call uses Groq client
        with patch("httpx.AsyncClient", side_effect=[mock_cm, groq_cm]):
            ir = await composite.generate_schematic("natural_language", {"content": "Build microservices"}, {})

    # Gemini made EXACTLY 1 attempt (no retry for 404)
    assert client_instance.post.call_count == 1
    # asyncio.sleep was NOT called for 404
    assert sleep_mock.call_count == 0
    # Groq was called and succeeded
    assert ir.title == "Groq Fallback Architecture"
    assert ir.used_fallback is True
    assert ir.provider_used == "groq"
    assert ir.fallback_reason.startswith("gemini_terminal:")


@pytest.mark.asyncio
async def test_gemini_429_retries_max_attempts():
    """A 429 must retry AI_MAX_RETRIES times with backoff, making AI_MAX_RETRIES + 1 total attempts."""
    secret_key = "AIzaSyD_fake_gemini_key_429_test"
    gemini = GeminiProvider(api_key=secret_key)

    mock_resp_429 = MagicMock(spec=httpx.Response)
    mock_resp_429.status_code = 429
    mock_resp_429.is_error = True
    mock_resp_429.text = '{"error": {"code": 429, "message": "Resource exhausted"}}'
    mock_resp_429.headers = {"Retry-After": "1"}
    req_429 = httpx.Request("POST", f"https://generativelanguage.googleapis.com/?key={secret_key}")
    mock_resp_429.raise_for_status.side_effect = httpx.HTTPStatusError("Too Many Requests", request=req_429, response=mock_resp_429)

    client_instance = AsyncMock()
    client_instance.post = AsyncMock(return_value=mock_resp_429)

    mock_cm = MagicMock()
    mock_cm.__aenter__.return_value = client_instance
    mock_cm.__aexit__.return_value = None

    sleep_mock = AsyncMock()

    with patch("httpx.AsyncClient", return_value=mock_cm), \
         patch.object(settings, "AI_MAX_RETRIES", 2), \
         patch("asyncio.sleep", sleep_mock):

        with pytest.raises(RuntimeError, match="Gemini generation failed"):
            await gemini.generate_schematic("natural_language", {"content": "Test prompt"}, {})

    # AI_MAX_RETRIES = 2 => exactly 3 total attempts
    assert client_instance.post.call_count == 3
    # 2 backoff sleeps between the 3 attempts
    assert sleep_mock.call_count == 2


@pytest.mark.asyncio
async def test_gemini_500_retries_and_succeeds():
    """A transient 500 error is retried and succeeds on subsequent attempt."""
    gemini = GeminiProvider(api_key="mock-key")

    mock_resp_500 = MagicMock(spec=httpx.Response)
    mock_resp_500.status_code = 500
    mock_resp_500.is_error = True
    mock_resp_500.text = '{"error": "Internal Server Error"}'
    mock_resp_500.headers = {}
    mock_resp_500.raise_for_status.side_effect = httpx.HTTPStatusError(
        "Server Error",
        request=httpx.Request("POST", "https://api.test"),
        response=mock_resp_500,
    )

    valid_payload = {
        "title": "Recovered 500 Architecture",
        "description": "Recovered after 500 retry",
        "confidence_score": 0.95,
        "assumptions": [],
        "warnings": [],
        "scenes": [{
            "title": "Flow",
            "stages": [{
                "title": "Stage",
                "type": "service",
                "description": "Redis Cache",
                "nodes": [{"id": "cache", "label": "Redis Cluster Cache", "type": "cache"}],
                "connections": [],
                "source_references": [],
            }],
        }],
    }
    mock_resp_200 = MagicMock(spec=httpx.Response)
    mock_resp_200.status_code = 200
    mock_resp_200.is_error = False
    mock_resp_200.json.return_value = {
        "candidates": [{"content": {"parts": [{"text": json.dumps(valid_payload)}]}}]
    }
    mock_resp_200.raise_for_status = MagicMock()

    client_instance = AsyncMock()
    client_instance.post = AsyncMock(side_effect=[mock_resp_500, mock_resp_200])

    mock_cm = MagicMock()
    mock_cm.__aenter__.return_value = client_instance
    mock_cm.__aexit__.return_value = None

    sleep_mock = AsyncMock()

    with patch("httpx.AsyncClient", return_value=mock_cm), \
         patch.object(settings, "AI_MAX_RETRIES", 2), \
         patch("asyncio.sleep", sleep_mock):

        ir = await gemini.generate_schematic("natural_language", {"content": "Test prompt"}, {})

    assert ir.title == "Recovered 500 Architecture"
    assert client_instance.post.call_count == 2
    assert sleep_mock.call_count == 1


@pytest.mark.asyncio
async def test_api_key_redacted_from_caplog(caplog):
    """Verifies that API keys never leak into logging output."""
    secret_key = "AIzaSyD_super_secret_production_key_1234"
    gemini = GeminiProvider(api_key=secret_key)

    mock_resp_404 = MagicMock(spec=httpx.Response)
    mock_resp_404.status_code = 404
    mock_resp_404.is_error = True
    mock_resp_404.text = f'Error details for key={secret_key}: model not found'
    req_404 = httpx.Request("POST", f"https://generativelanguage.googleapis.com/v1beta/models/invalid:generateContent?key={secret_key}")
    mock_resp_404.raise_for_status.side_effect = httpx.HTTPStatusError("Not Found", request=req_404, response=mock_resp_404)

    client_instance = AsyncMock()
    client_instance.post = AsyncMock(return_value=mock_resp_404)

    mock_cm = MagicMock()
    mock_cm.__aenter__.return_value = client_instance
    mock_cm.__aexit__.return_value = None

    with patch("httpx.AsyncClient", return_value=mock_cm), \
         caplog.at_level(logging.WARNING):

        try:
            await gemini.generate_schematic("natural_language", {"content": "Test prompt"}, {})
        except RuntimeError:
            pass

    # The raw API key MUST NOT appear anywhere in logged records
    assert secret_key not in caplog.text
    # Redacted pattern must be present
    assert "key=***" in caplog.text or "AIza***" in caplog.text


@pytest.mark.asyncio
async def test_gemini_429_fallback_transient_reason_and_retry_after():
    """A 429 falling through to Groq records fallback_reason starting with gemini_transient:, and sleeps Retry-After duration."""
    secret_key = "AIzaSyD_fake_gemini_key_429_test"
    gemini = GeminiProvider(api_key=secret_key)
    groq = GroqProvider(api_key="gsk_fake_groq_test_key")

    mock_resp_429 = MagicMock(spec=httpx.Response)
    mock_resp_429.status_code = 429
    mock_resp_429.is_error = True
    mock_resp_429.text = '{"error": {"code": 429, "message": "Resource exhausted"}}'
    mock_resp_429.headers = {"Retry-After": "3"}
    req_429 = httpx.Request("POST", f"https://generativelanguage.googleapis.com/?key={secret_key}")
    mock_resp_429.raise_for_status.side_effect = httpx.HTTPStatusError("Too Many Requests", request=req_429, response=mock_resp_429)

    client_instance = AsyncMock()
    client_instance.post = AsyncMock(return_value=mock_resp_429)
    mock_cm = MagicMock()
    mock_cm.__aenter__.return_value = client_instance
    mock_cm.__aexit__.return_value = None

    valid_groq_payload = {
        "title": "Groq Fallback Architecture",
        "description": "Synthesized after Gemini 429",
        "confidence_score": 0.95,
        "assumptions": [],
        "warnings": [],
        "scenes": [{
            "title": "Flow",
            "stages": [{
                "title": "Ingress",
                "type": "gateway",
                "description": "Envoy proxy",
                "nodes": [{"id": "gw", "label": "Envoy Ingress Gateway", "type": "gateway"}],
                "connections": [],
                "source_references": [],
            }],
        }],
    }
    groq_resp = MagicMock(spec=httpx.Response)
    groq_resp.status_code = 200
    groq_resp.is_error = False
    groq_resp.json.return_value = {
        "choices": [{"message": {"content": json.dumps(valid_groq_payload)}}]
    }
    groq_resp.raise_for_status = MagicMock()
    groq_client = AsyncMock()
    groq_client.post = AsyncMock(return_value=groq_resp)
    groq_cm = MagicMock()
    groq_cm.__aenter__.return_value = groq_client
    groq_cm.__aexit__.return_value = None

    sleep_mock = AsyncMock()
    composite = CompositeAIProvider(gemini=gemini, groq=groq)

    with patch.object(settings, "GEMINI_API_KEY", secret_key), \
         patch.object(settings, "GROQ_API_KEY", "gsk_fake_groq_test_key"), \
         patch.object(settings, "AI_MAX_RETRIES", 1), \
         patch("asyncio.sleep", sleep_mock):

        with patch("httpx.AsyncClient", side_effect=[mock_cm, mock_cm, groq_cm]):
            ir = await composite.generate_schematic("natural_language", {"content": "Build microservices"}, {})

    assert ir.fallback_reason.startswith("gemini_transient:")
    # Slept Retry-After duration of 3 (or 3.0)
    assert any(args[0] == 3 or args[0] == 3.0 for args, _ in sleep_mock.call_args_list)


@pytest.mark.asyncio
async def test_groq_uses_settings_model_reasoning_effort_and_json_schema(monkeypatch):
    """GroqProvider reads settings.GROQ_MODEL and sends reasoning_effort=low with json_schema response_format."""
    monkeypatch.setattr(settings, "GROQ_MODEL", "openai/gpt-oss-120b")
    groq = GroqProvider(api_key="gsk_fake_groq_test_key")

    valid_payload = {
        "title": "Checkout Flow",
        "description": "Order processing pipeline",
        "confidence_score": 0.92,
        "assumptions": [],
        "warnings": [],
        "scenes": [{
            "title": "Checkout",
            "stages": [{
                "title": "API Entry",
                "type": "gateway",
                "description": "Receives checkout orders",
                "nodes": [{"id": "gw", "label": "Order Entry Gate", "type": "gateway"}],
                "connections": [],
                "source_references": [],
            }],
        }],
    }
    mock_resp = MagicMock(spec=httpx.Response)
    mock_resp.status_code = 200
    mock_resp.is_error = False
    mock_resp.json.return_value = {"choices": [{"message": {"content": json.dumps(valid_payload)}}]}
    mock_resp.raise_for_status = MagicMock()

    client_inst = AsyncMock()
    client_inst.post = AsyncMock(return_value=mock_resp)
    cm = MagicMock()
    cm.__aenter__.return_value = client_inst
    cm.__aexit__.return_value = None

    with patch("httpx.AsyncClient", return_value=cm):
        ir = await groq.generate_schematic("natural_language", {"content": "Order checkout"}, {})

    assert ir.provider_used == "groq"
    sent_json = client_inst.post.call_args.kwargs["json"]
    assert sent_json["model"] == "openai/gpt-oss-120b"
    assert sent_json["reasoning_effort"] == "low"
    assert sent_json["response_format"]["type"] == "json_schema"

    # Overriding settings.GROQ_MODEL immediately overrides outbound payload model
    monkeypatch.setattr(settings, "GROQ_MODEL", "custom-groq-override")
    with patch("httpx.AsyncClient", return_value=cm):
        await groq.generate_schematic("natural_language", {"content": "Order checkout"}, {})
    assert client_inst.post.call_args.kwargs["json"]["model"] == "custom-groq-override"
