import logging

from app.services.ai.providers import (
    AIProvider,
    GeminiProvider,
    GroqProvider,
    TemplateProvider,
    CompositeAIProvider,
)
from app.services.ai.generate import (
    generate_schematic_ir,
    create_ai_generation_job,
    run_ai_generation_job,
    apply_ai_generation_to_project,
    get_unified_ai_provider,
)

logger = logging.getLogger(__name__)

# Backwards compatibility alias
MockAIProvider = TemplateProvider
GeminiAIProvider = GeminiProvider


def get_ai_provider() -> AIProvider:
    return get_unified_ai_provider()


__all__ = [
    "AIProvider",
    "MockAIProvider",
    "GeminiAIProvider",
    "TemplateProvider",
    "GroqProvider",
    "CompositeAIProvider",
    "get_ai_provider",
    "create_ai_generation_job",
    "run_ai_generation_job",
    "apply_ai_generation_to_project",
    "generate_schematic_ir",
]
