import logging
from typing import Protocol, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.ai_generation import AiGenerationJob
from app.models.scene import Scene
from app.schemas.ai_generation import AiIntermediateRepresentation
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
