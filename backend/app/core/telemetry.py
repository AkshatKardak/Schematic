"""OpenTelemetry tracer provider and instrumentation utilities for Schematic."""
import logging
from typing import Optional
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.resources import Resource

logger = logging.getLogger("schematic.telemetry")

_provider: Optional[TracerProvider] = None


def setup_telemetry(service_name: str = "schematic-api") -> TracerProvider:
    """Initialize OpenTelemetry tracer provider if not already initialized."""
    global _provider
    if _provider is None:
        resource = Resource.create({"service.name": service_name, "service.version": "0.1.0"})
        _provider = TracerProvider(resource=resource)
        trace.set_tracer_provider(_provider)
        logger.info("OpenTelemetry TracerProvider initialized for service: %s", service_name)
    return _provider


def get_tracer(name: str = "schematic") -> trace.Tracer:
    """Return a named OpenTelemetry tracer instance."""
    if _provider is None:
        setup_telemetry()
    return trace.get_tracer(name)
