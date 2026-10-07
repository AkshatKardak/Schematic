"""Prometheus metrics registry and instrumentation for Schematic API."""
import time
from typing import Optional
from prometheus_client import (
    Counter,
    Histogram,
    Gauge,
    generate_latest,
    CONTENT_TYPE_LATEST,
    CollectorRegistry,
    REGISTRY,
)

# Shared Metrics
REQUEST_DURATION = Histogram(
    "http_request_duration_seconds",
    "HTTP request duration in seconds",
    ["method", "path", "status"],
    buckets=(0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0),
)

AI_GENERATION_DURATION = Histogram(
    "ai_generation_duration_seconds",
    "AI scene generation latency in seconds",
    ["format", "provider"],
    buckets=(0.1, 0.5, 1.0, 2.0, 5.0, 10.0, 20.0, 30.0),
)

AI_FALLBACK_COUNT = Counter(
    "ai_fallback_total",
    "Total count of AI provider fallback events",
    ["attempted_provider", "fallback_provider", "reason"],
)

AI_REQUESTS_COUNT = Counter(
    "ai_requests_total",
    "Total count of AI generation requests",
    ["format", "provider", "status"],
)

AI_FALLBACK_RATE = Gauge(
    "ai_fallback_rate",
    "Observed AI generation fallback rate (fallbacks / total_requests)",
)

WEBSOCKET_CONNECTIONS = Gauge(
    "websocket_connections_active",
    "Active live collaboration WebSocket connections across scene channels",
)

_total_ai_requests = 0
_total_ai_fallbacks = 0


def record_ai_request(fmt: str, provider: str, status: str, duration: float) -> None:
    """Record an AI generation request and update latency and rate metrics."""
    global _total_ai_requests
    _total_ai_requests += 1
    AI_REQUESTS_COUNT.labels(format=fmt, provider=provider, status=status).inc()
    AI_GENERATION_DURATION.labels(format=fmt, provider=provider).observe(duration)
    _update_fallback_rate()


def record_ai_fallback(attempted: str, fallback: str, reason: str) -> None:
    """Record an AI provider fallback event."""
    global _total_ai_fallbacks
    _total_ai_fallbacks += 1
    AI_FALLBACK_COUNT.labels(
        attempted_provider=attempted,
        fallback_provider=fallback,
        reason=reason[:50],
    ).inc()
    _update_fallback_rate()


def _update_fallback_rate() -> None:
    if _total_ai_requests > 0:
        rate = round(_total_ai_fallbacks / _total_ai_requests, 4)
        AI_FALLBACK_RATE.set(rate)
    else:
        AI_FALLBACK_RATE.set(0.0)


def get_metrics_payload() -> tuple[bytes, str]:
    """Return raw Prometheus metrics string bytes and content-type."""
    _update_fallback_rate()
    return generate_latest(REGISTRY), CONTENT_TYPE_LATEST
