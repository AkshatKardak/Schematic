"""OpenTelemetry tracer provider and instrumentation utilities for Schematic."""
import logging
import os
from typing import Optional, Any
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.resources import Resource

logger = logging.getLogger("schematic.telemetry")

_provider: Optional[Any] = None


def setup_telemetry(service_name: str = "schematic-api", app: Any = None) -> Any:
    """Initialize OpenTelemetry tracer provider.
    If OTEL_EXPORTER_OTLP_ENDPOINT is configured, initializes OTLP HTTP exporter and instruments
    FastAPI, httpx, and SQLAlchemy. If no endpoint is configured, operates with zero export overhead."""
    global _provider
    if _provider is not None:
        return _provider

    endpoint = os.environ.get("OTEL_EXPORTER_OTLP_ENDPOINT", "").strip()
    if not endpoint:
        try:
            from app.core.config import settings
            endpoint = getattr(settings, "OTEL_EXPORTER_OTLP_ENDPOINT", "").strip()
        except Exception:
            endpoint = ""

    resource = Resource.create({"service.name": service_name, "service.version": "0.1.0"})
    _provider = TracerProvider(resource=resource)

    if endpoint:
        try:
            from opentelemetry.sdk.trace.export import BatchSpanProcessor
            from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter

            exporter = OTLPSpanExporter(endpoint=endpoint)
            span_processor = BatchSpanProcessor(exporter)
            _provider.add_span_processor(span_processor)
            logger.info("OpenTelemetry OTLP exporter connected to endpoint: %s", endpoint)
        except Exception as exc:
            logger.warning("Could not initialize OTLP exporter (%s); continuing with in-process provider", exc)

        # Instrument FastAPI, HTTPX, and SQLAlchemy if libraries available
        if app is not None:
            try:
                from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
                FastAPIInstrumentor.instrument_app(app)
                logger.info("FastAPI OpenTelemetry instrumentation active")
            except Exception:
                pass

        try:
            from opentelemetry.instrumentation.httpx import HTTPXClientInstrumentor
            HTTPXClientInstrumentor().instrument()
        except Exception:
            pass

        try:
            from opentelemetry.instrumentation.sqlalchemy import SQLAlchemyInstrumentor
            SQLAlchemyInstrumentor().instrument()
        except Exception:
            pass
    else:
        logger.info("OpenTelemetry initialized with in-process TracerProvider (OTLP exporter disabled)")

    trace.set_tracer_provider(_provider)
    return _provider


def get_tracer(name: str = "schematic") -> trace.Tracer:
    """Return a named OpenTelemetry tracer instance."""
    if _provider is None:
        setup_telemetry()
    return trace.get_tracer(name)
