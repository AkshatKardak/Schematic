"""5-step Story AI fallback chain with fast fallthrough, 25s budget, and 1-shot validation repair."""
from __future__ import annotations

import asyncio
import json
import logging
import time
from typing import Any, Callable, Coroutine

import httpx
from pydantic import BaseModel

from app.core.config import settings
from app.schemas.story import STORY_SYSTEM_PROMPT, StorySpec, validate_story
from app.services.ai.providers import repair_json_string
from app.services.architecture.story_recipes import build_local_story

logger = logging.getLogger(__name__)

DEFAULT_TOTAL_BUDGET_SECONDS = 25.0
PER_PROVIDER_TIMEOUT_SECONDS = 8.0


class _ProviderCallError(Exception):
    def __init__(self, reason: str, detail: str = "") -> None:
        super().__init__(detail or reason)
        self.reason = reason
        self.detail = detail


class StoryChainResult(BaseModel):
    story: StorySpec
    provider_used: str
    fallback_reason: str | None = None
    used_fallback: bool = False
    notice: str | None = None
    attempts: list[dict[str, str]] = []


def _extract_gemini_text(data: dict[str, Any]) -> str:
    return (
        data.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [{}])[0]
        .get("text", "")
    )


def _extract_chat_completion_text(data: dict[str, Any]) -> str:
    return data.get("choices", [{}])[0].get("message", {}).get("content", "")


async def _call_gemini_http(
    model: str,
    api_key: str,
    system_prompt: str,
    user_prompt: str,
    timeout_s: float,
) -> str:
    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}"
        f":generateContent?key={api_key}"
    )
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.4,
        },
    }
    try:
        async with httpx.AsyncClient(timeout=timeout_s) as client:
            resp = await client.post(url, json=payload)
    except httpx.TimeoutException as exc:
        raise _ProviderCallError("timeout", str(exc)) from exc
    except httpx.RequestError as exc:
        raise _ProviderCallError("request_error", str(exc)) from exc

    if resp.status_code == 429:
        raise _ProviderCallError("rate_limited", f"HTTP 429 from {model}")
    if resp.status_code >= 500:
        raise _ProviderCallError("server_error", f"HTTP {resp.status_code} from {model}")
    if resp.status_code >= 400:
        raise _ProviderCallError("client_error", f"HTTP {resp.status_code} from {model}")

    try:
        return _extract_gemini_text(resp.json())
    except (ValueError, KeyError, IndexError) as exc:
        raise _ProviderCallError("invalid_output", str(exc)) from exc


async def _call_groq_http(
    model: str,
    api_key: str,
    system_prompt: str,
    user_prompt: str,
    timeout_s: float,
) -> str:
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.4,
        "reasoning_effort": "low",
        "response_format": {
            "type": "json_schema",
            "json_schema": {
                "name": "story_spec",
                "strict": False,
                "schema": StorySpec.model_json_schema(),
            },
        },
    }
    try:
        async with httpx.AsyncClient(timeout=timeout_s) as client:
            resp = await client.post(url, headers=headers, json=payload)
    except httpx.TimeoutException as exc:
        raise _ProviderCallError("timeout", str(exc)) from exc
    except httpx.RequestError as exc:
        raise _ProviderCallError("request_error", str(exc)) from exc

    if resp.status_code == 429:
        raise _ProviderCallError("rate_limited", f"HTTP 429 from groq/{model}")
    if resp.status_code >= 500:
        raise _ProviderCallError("server_error", f"HTTP {resp.status_code} from groq/{model}")
    if resp.status_code >= 400:
        raise _ProviderCallError("client_error", f"HTTP {resp.status_code} from groq/{model}")

    try:
        return _extract_chat_completion_text(resp.json())
    except (ValueError, KeyError, IndexError) as exc:
        raise _ProviderCallError("invalid_output", str(exc)) from exc


async def _call_openrouter_http(
    model: str,
    api_key: str,
    system_prompt: str,
    user_prompt: str,
    timeout_s: float,
) -> str:
    url = "https://openrouter.ai/api/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://schematic.dev",
        "X-Title": "Schematic Story Generator",
    }
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        "temperature": 0.4,
        "response_format": {"type": "json_object"},
    }
    try:
        async with httpx.AsyncClient(timeout=timeout_s) as client:
            resp = await client.post(url, headers=headers, json=payload)
    except httpx.TimeoutException as exc:
        raise _ProviderCallError("timeout", str(exc)) from exc
    except httpx.RequestError as exc:
        raise _ProviderCallError("request_error", str(exc)) from exc

    if resp.status_code == 429:
        raise _ProviderCallError("rate_limited", f"HTTP 429 from openrouter/{model}")
    if resp.status_code >= 500:
        raise _ProviderCallError("server_error", f"HTTP {resp.status_code} from openrouter/{model}")
    if resp.status_code >= 400:
        raise _ProviderCallError("client_error", f"HTTP {resp.status_code} from openrouter/{model}")

    try:
        return _extract_chat_completion_text(resp.json())
    except (ValueError, KeyError, IndexError) as exc:
        raise _ProviderCallError("invalid_output", str(exc)) from exc


ProviderCaller = Callable[[str, str, float], Coroutine[Any, Any, str]]


class StoryChainOrchestrator:
    """
    Executes the 5-step story generation fallback chain:
      1. gemini       (settings.GEMINI_MODEL)
      2. gemini-lite  (settings.GEMINI_MODEL_LITE)
      3. groq         (settings.GROQ_MODEL)
      4. openrouter   (settings.OPENROUTER_MODEL)
      5. local        (deterministic story recipes)
    """

    def __init__(
        self,
        callers: dict[str, ProviderCaller] | None = None,
        total_budget_seconds: float = DEFAULT_TOTAL_BUDGET_SECONDS,
    ) -> None:
        self._custom_callers = callers or {}
        self.total_budget_seconds = max(1.0, float(total_budget_seconds))

    def _default_caller_for(self, name: str) -> tuple[bool, ProviderCaller | None]:
        if name in self._custom_callers:
            return True, self._custom_callers[name]

        if name == "gemini":
            key = getattr(settings, "GEMINI_API_KEY", "") or ""
            model = getattr(settings, "GEMINI_MODEL", "gemini-3.6-flash")
            if not key:
                return False, None
            return True, lambda sys_p, usr_p, t: _call_gemini_http(model, key, sys_p, usr_p, t)

        if name == "gemini-lite":
            key = getattr(settings, "GEMINI_API_KEY", "") or ""
            model = getattr(settings, "GEMINI_MODEL_LITE", "gemini-3.5-flash-lite")
            if not key:
                return False, None
            return True, lambda sys_p, usr_p, t: _call_gemini_http(model, key, sys_p, usr_p, t)

        if name == "groq":
            key = getattr(settings, "GROQ_API_KEY", "") or ""
            model = getattr(settings, "GROQ_MODEL", "openai/gpt-oss-120b")
            if not key:
                return False, None
            return True, lambda sys_p, usr_p, t: _call_groq_http(model, key, sys_p, usr_p, t)

        if name == "openrouter":
            key = getattr(settings, "OPENROUTER_API_KEY", "") or ""
            model = getattr(settings, "OPENROUTER_MODEL", "google/gemma-3-27b-it:free")
            if not key:
                return False, None
            return True, lambda sys_p, usr_p, t: _call_openrouter_http(model, key, sys_p, usr_p, t)

        return False, None

    async def _try_provider_with_single_repair(
        self,
        provider_name: str,
        caller: ProviderCaller,
        prompt: str,
        deadline: float,
    ) -> StorySpec:
        remaining = deadline - time.monotonic()
        if remaining <= 0.05:
            raise _ProviderCallError("budget_exceeded", "Overall story budget exceeded")

        timeout_s = min(remaining, PER_PROVIDER_TIMEOUT_SECONDS)
        user_prompt = f"Create a plain-English visual story for this idea:\n\n{prompt.strip()}"
        raw_text = await caller(STORY_SYSTEM_PROMPT, user_prompt, timeout_s)

        first_errors: list[str]
        try:
            parsed = json.loads(repair_json_string(raw_text))
            spec, first_errors = validate_story(parsed)
        except json.JSONDecodeError as exc:
            parsed = None
            spec = None
            first_errors = [f"invalid JSON: {exc}"]

        if spec is not None:
            return spec

        # Single repair attempt on the same provider before immediate fallthrough
        remaining_repair = deadline - time.monotonic()
        if remaining_repair <= 0.15:
            raise _ProviderCallError("invalid_output", "; ".join(first_errors))

        repair_prompt = (
            f"Original request: {prompt.strip()}\n\n"
            f"Your previous JSON output had validation errors:\n- "
            + "\n- ".join(first_errors[:6])
            + f"\n\nPrevious response:\n{raw_text[:2500]}\n\n"
            "Fix ONLY those errors and return valid JSON matching the exact schema."
        )
        repaired_text = await caller(
            STORY_SYSTEM_PROMPT,
            repair_prompt,
            min(remaining_repair, PER_PROVIDER_TIMEOUT_SECONDS),
        )
        try:
            repaired_parsed = json.loads(repair_json_string(repaired_text))
        except json.JSONDecodeError as exc:
            raise _ProviderCallError("invalid_output", f"Repair JSON decode error: {exc}") from exc

        repaired_spec, second_errors = validate_story(repaired_parsed)
        if repaired_spec is not None:
            return repaired_spec

        raise _ProviderCallError(
            "invalid_output",
            f"Validation failed after repair ({provider_name}): {'; '.join(second_errors)}",
        )

    async def generate_story(self, prompt: str) -> StoryChainResult:
        """Run the 5-step chain within self.total_budget_seconds, always succeeding via local recipes."""
        clean_prompt = (prompt or "").strip() or "How an everyday web app works"
        deadline = time.monotonic() + self.total_budget_seconds
        attempts: list[dict[str, str]] = []
        first_failure_reason: str | None = None

        async def _run_remote_steps() -> StoryChainResult | None:
            nonlocal first_failure_reason
            for step_name in ("gemini", "gemini-lite", "groq", "openrouter"):
                configured, caller = self._default_caller_for(step_name)
                if not configured or caller is None:
                    reason = "no_key"
                    attempts.append({"provider": step_name, "status": "skipped", "reason": reason})
                    if first_failure_reason is None:
                        first_failure_reason = reason
                    continue

                remaining = deadline - time.monotonic()
                if remaining <= 0.05:
                    reason = "budget_exceeded"
                    attempts.append({"provider": step_name, "status": "skipped", "reason": reason})
                    if first_failure_reason is None:
                        first_failure_reason = reason
                    break

                try:
                    spec = await self._try_provider_with_single_repair(
                        step_name, caller, clean_prompt, deadline
                    )
                    attempts.append({"provider": step_name, "status": "ok", "reason": ""})
                    used_fb = step_name != "gemini"
                    return StoryChainResult(
                        story=spec,
                        provider_used=step_name,
                        fallback_reason=first_failure_reason if used_fb else None,
                        used_fallback=used_fb,
                        notice="Made with the backup helper" if used_fb else None,
                        attempts=attempts,
                    )
                except _ProviderCallError as exc:
                    attempts.append({"provider": step_name, "status": "failed", "reason": exc.reason})
                    if first_failure_reason is None:
                        first_failure_reason = exc.reason
                    logger.info("Story step %s fell through (%s)", step_name, exc.reason)
                except asyncio.TimeoutError:
                    attempts.append({"provider": step_name, "status": "failed", "reason": "timeout"})
                    if first_failure_reason is None:
                        first_failure_reason = "timeout"
                except Exception as exc:
                    attempts.append({"provider": step_name, "status": "failed", "reason": "unexpected_error"})
                    if first_failure_reason is None:
                        first_failure_reason = "unexpected_error"
                    logger.warning("Unexpected story step error on %s: %s", step_name, exc)
            return None

        try:
            remote_res = await asyncio.wait_for(_run_remote_steps(), timeout=self.total_budget_seconds)
            if remote_res is not None:
                return remote_res
        except asyncio.TimeoutError:
            if first_failure_reason is None:
                first_failure_reason = "budget_exceeded"

        local_spec = build_local_story(clean_prompt)
        attempts.append({"provider": "local", "status": "ok", "reason": ""})
        return StoryChainResult(
            story=local_spec,
            provider_used="local",
            fallback_reason=first_failure_reason or "no_key",
            used_fallback=True,
            notice="Made with the backup helper",
            attempts=attempts,
        )
