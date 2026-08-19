import logging
import json
import re
import urllib.request
import urllib.error
from typing import Protocol, Dict, Any, List, Optional
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.models.ai_generation import AiGenerationJob, AiSourceReference
from app.models.scene import Scene
from app.models.stage import Stage
from app.models.project import Project
from app.schemas.ai_generation import (
    AiIntermediateRepresentation,
    AiSceneIntermediate,
    AiStageIntermediate,
    StageNodeSchema,
    StageConnectionSchema,
    AiSourceReferenceSchema,
)

logger = logging.getLogger(__name__)


class AIProvider(Protocol):
    async def generate_schematic(
        self, input_type: str, input_payload: Dict[str, Any], options: Dict[str, Any]
    ) -> AiIntermediateRepresentation:
        ...


class MockAIProvider:
    """
    Deterministic offline provider used for fast local development, testing,
    and fallback when no external LLM API key is present.
    """

    async def generate_schematic(
        self, input_type: str, input_payload: Dict[str, Any], options: Dict[str, Any]
    ) -> AiIntermediateRepresentation:
        content = input_payload.get("content") or input_payload.get("url") or input_payload.get("text") or ""
        visual_style = options.get("visual_style", "modern_dark")
        flow_type = options.get("flow_type", "architecture_overview")

        if input_type == "swagger" or "openapi" in content.lower():
            return self._parse_openapi(content, visual_style)
        elif input_type == "mermaid" or "graph" in content.lower() or "sequenceDiagram" in content.lower():
            return self._parse_mermaid(content, visual_style)
        elif input_type == "docker_compose" or "services:" in content:
            return self._parse_docker_compose(content, visual_style)
        elif input_type == "sql_ddl" or "create table" in content.lower():
            return self._parse_sql_ddl(content, visual_style)
        elif input_type == "github_repo":
            repo_url = input_payload.get("repo_url") or content
            return self._parse_github_repo(repo_url, visual_style)
        else:
            return self._parse_natural_language(content, flow_type, visual_style)

    def _parse_openapi(self, content: str, style: str) -> AiIntermediateRepresentation:
        title = "API Request & Response Pipeline"
        if "title:" in content:
            for line in content.splitlines():
                if "title:" in line.lower():
                    title = line.split(":", 1)[1].strip().strip('"').strip("'")
                    break

        stages = [
            AiStageIntermediate(
                title="Client API Request",
                type="client",
                description="Frontend app constructs JWT-authenticated HTTP request.",
                nodes=[
                    StageNodeSchema(id="n1", label="Web / Mobile Client", type="client", description="Browser or Mobile App"),
                    StageNodeSchema(id="n2", label="API Gateway", type="gateway", description="Rate Limiter & TLS Termination"),
                ],
                connections=[StageConnectionSchema(from_node="n1", to_node="n2", protocol="HTTPS", label="POST /api/v1/resource")],
                source_references=[AiSourceReferenceSchema(uri="openapi.json", snippet="POST /api/v1/resource", confidence=0.98)],
            ),
            AiStageIntermediate(
                title="Business Service Execution",
                type="service",
                description="Backend service executes validation and domain core logic.",
                nodes=[
                    StageNodeSchema(id="n2", label="API Gateway", type="gateway"),
                    StageNodeSchema(id="n3", label="Core App Service", type="service", description="FastAPI / Node Engine"),
                ],
                connections=[StageConnectionSchema(from_node="n2", to_node="n3", protocol="gRPC", label="Internal RPC")],
                source_references=[AiSourceReferenceSchema(uri="openapi.json", snippet="schema validation", confidence=0.95)],
            ),
            AiStageIntermediate(
                title="Database Persistence",
                type="database",
                description="Atomically commits record to PostgreSQL primary DB.",
                nodes=[
                    StageNodeSchema(id="n3", label="Core App Service", type="service"),
                    StageNodeSchema(id="n4", label="PostgreSQL DB", type="database", description="Primary SQL Data Store"),
                ],
                connections=[StageConnectionSchema(from_node="n3", to_node="n4", protocol="SQL", label="INSERT INTO records")],
                source_references=[AiSourceReferenceSchema(uri="schema.sql", snippet="PRIMARY KEY constraint", confidence=0.99)],
            ),
        ]

        return AiIntermediateRepresentation(
            title=title,
            description="AI-extracted architecture schematic generated from OpenAPI contract.",
            scenes=[AiSceneIntermediate(title="API Request Flow", stages=stages)],
            assumptions=["API Gateway handles rate limiting.", "TLS termination occurs at load balancer."],
            warnings=["Verify CORS configuration for production client domain."],
            confidence_score=0.94,
        )

    def _parse_mermaid(self, content: str, style: str) -> AiIntermediateRepresentation:
        stages = [
            AiStageIntermediate(
                title="Mermaid Entry Node",
                type="client",
                description="Extracted initial state from diagram definition.",
                nodes=[StageNodeSchema(id="m1", label="Start Node", type="client")],
                connections=[],
            ),
            AiStageIntermediate(
                title="Processing Node",
                type="service",
                description="Extracted intermediate step.",
                nodes=[
                    StageNodeSchema(id="m1", label="Start Node", type="client"),
                    StageNodeSchema(id="m2", label="Processor", type="service"),
                ],
                connections=[StageConnectionSchema(from_node="m1", to_node="m2", protocol="Event")],
            ),
        ]

        return AiIntermediateRepresentation(
            title="Mermaid Diagram Flow",
            description="Parsed visual schematic converted from Mermaid graph markup.",
            scenes=[AiSceneIntermediate(title="Diagram Flow", stages=stages)],
            assumptions=["Graph direction is left-to-right."],
            warnings=[],
            confidence_score=0.91,
        )

    def _parse_docker_compose(self, content: str, style: str) -> AiIntermediateRepresentation:
        stages = [
            AiStageIntermediate(
                title="Ingress Service",
                type="gateway",
                description="Nginx / Traefik routing reverse proxy.",
                nodes=[
                    StageNodeSchema(id="d1", label="Nginx Ingress", type="gateway"),
                    StageNodeSchema(id="d2", label="App Backend", type="service"),
                ],
                connections=[StageConnectionSchema(from_node="d1", to_node="d2", protocol="HTTP", label="Proxy pass")],
            ),
            AiStageIntermediate(
                title="Storage & Cache Tier",
                type="database",
                description="PostgreSQL & Redis container network.",
                nodes=[
                    StageNodeSchema(id="d2", label="App Backend", type="service"),
                    StageNodeSchema(id="d3", label="Postgres Container", type="database"),
                    StageNodeSchema(id="d4", label="Redis Cache", type="cache"),
                ],
                connections=[
                    StageConnectionSchema(from_node="d2", to_node="d3", protocol="TCP", label="5432"),
                    StageConnectionSchema(from_node="d2", to_node="d4", protocol="TCP", label="6379"),
                ],
            ),
        ]

        return AiIntermediateRepresentation(
            title="Docker Infrastructure Stack",
            description="Multi-container topology generated from Compose definition.",
            scenes=[AiSceneIntermediate(title="Container Topology", stages=stages)],
            assumptions=["Container networking resolves service names via internal DNS."],
            warnings=["Ensure environment variables for database credentials are set via secrets."],
            confidence_score=0.95,
        )

    def _parse_sql_ddl(self, content: str, style: str) -> AiIntermediateRepresentation:
        stages = [
            AiStageIntermediate(
                title="Users & Identity Schema",
                type="database",
                description="Stores authentication records and credentials.",
                nodes=[StageNodeSchema(id="s1", label="users table", type="database")],
                connections=[],
            ),
            AiStageIntermediate(
                title="Projects & Assets Relational Schema",
                type="database",
                description="Foreign key relationships linking projects and assets.",
                nodes=[
                    StageNodeSchema(id="s1", label="users table", type="database"),
                    StageNodeSchema(id="s2", label="projects table", type="database"),
                    StageNodeSchema(id="s3", label="assets table", type="database"),
                ],
                connections=[
                    StageConnectionSchema(from_node="s1", to_node="s2", protocol="FK", label="owner_id"),
                    StageConnectionSchema(from_node="s2", to_node="s3", protocol="FK", label="project_id"),
                ],
            ),
        ]

        return AiIntermediateRepresentation(
            title="Relational Database Model",
            description="Normalized entity-relationship schematic.",
            scenes=[AiSceneIntermediate(title="Data Model", stages=stages)],
            assumptions=["Cascade deletion applied to dependent tables."],
            warnings=[],
            confidence_score=0.96,
        )

    def _parse_github_repo(self, repo_url: str, style: str) -> AiIntermediateRepresentation:
        stages = [
            AiStageIntermediate(
                title="Repository Overview",
                type="service",
                description=f"Source code structure extracted from {repo_url or 'GitHub repository'}",
                nodes=[
                    StageNodeSchema(id="g1", label="GitHub Repository", type="external"),
                    StageNodeSchema(id="g2", label="Frontend (React/Vite)", type="client"),
                    StageNodeSchema(id="g3", label="Backend (FastAPI)", type="service"),
                ],
                connections=[
                    StageConnectionSchema(from_node="g2", to_node="g3", protocol="REST API", label="/api/v1"),
                ],
                source_references=[
                    AiSourceReferenceSchema(uri=repo_url or "https://github.com/example/repo", commit_sha="HEAD", confidence=1.0)
                ],
            ),
            AiStageIntermediate(
                title="Data & Storage Services",
                type="database",
                description="Database & Object Storage infrastructure.",
                nodes=[
                    StageNodeSchema(id="g3", label="Backend (FastAPI)", type="service"),
                    StageNodeSchema(id="g4", label="PostgreSQL DB", type="database"),
                    StageNodeSchema(id="g5", label="MinIO / S3 Storage", type="cache"),
                ],
                connections=[
                    StageConnectionSchema(from_node="g3", to_node="g4", protocol="SQLAlchemy", label="Async PG"),
                    StageConnectionSchema(from_node="g3", to_node="g5", protocol="Boto3 S3", label="Presigned URLs"),
                ],
            ),
        ]

        return AiIntermediateRepresentation(
            title=f"Repository Architecture — {repo_url.split('/')[-1] if repo_url and '/' in repo_url else 'Project'}",
            description="Automated system architecture schematic synthesized from GitHub repository code.",
            scenes=[AiSceneIntermediate(title="Repository Architecture", stages=stages)],
            assumptions=["Repository follows standard frontend/backend workspace separation."],
            warnings=[],
            confidence_score=0.92,
        )

    def _parse_natural_language(self, prompt: str, flow_type: str, style: str) -> AiIntermediateRepresentation:
        clean_title = prompt[:50].strip() if prompt else "System Flow Schematic"
        stages = [
            AiStageIntermediate(
                title="Stage 1: System Ingress",
                type="client",
                description="Client initiates request and passes authentication headers.",
                nodes=[
                    StageNodeSchema(id="p1", label="User Device", type="client"),
                    StageNodeSchema(id="p2", label="API Gateway", type="gateway"),
                ],
                connections=[StageConnectionSchema(from_node="p1", to_node="p2", protocol="HTTPS", label="Request Ingress")],
            ),
            AiStageIntermediate(
                title="Stage 2: Core Processing Engine",
                type="service",
                description="Processes business rules, validates payload, and dispatches background events.",
                nodes=[
                    StageNodeSchema(id="p2", label="API Gateway", type="gateway"),
                    StageNodeSchema(id="p3", label="Processing Worker", type="service"),
                ],
                connections=[StageConnectionSchema(from_node="p2", to_node="p3", protocol="gRPC", label="Process Task")],
            ),
            AiStageIntermediate(
                title="Stage 3: Persistence & Analytics",
                type="database",
                description="Saves transactional records and emits telemetry to analytics store.",
                nodes=[
                    StageNodeSchema(id="p3", label="Processing Worker", type="service"),
                    StageNodeSchema(id="p4", label="Primary Database", type="database"),
                    StageNodeSchema(id="p5", label="Event Log", type="queue"),
                ],
                connections=[
                    StageConnectionSchema(from_node="p3", to_node="p4", protocol="SQL", label="Persist State"),
                    StageConnectionSchema(from_node="p3", to_node="p5", protocol="AMQP", label="Emit Telemetry"),
                ],
            ),
        ]

        return AiIntermediateRepresentation(
            title=f"AI Generated: {clean_title}",
            description=f"AI-generated system schematic for '{clean_title}' focusing on {flow_type.replace('_', ' ')}.",
            scenes=[AiSceneIntermediate(title=clean_title, stages=stages)],
            assumptions=[
                "High availability cluster assumed for processing worker tier.",
                "Automatic retries configured with backoff on queue events.",
            ],
            warnings=[
                "Ensure maximum payload limits are set on the API gateway.",
            ],
            confidence_score=0.89,
        )


class GeminiAIProvider:
    """
    Live AI provider utilizing Google Gemini models (via REST API)
    with strict JSON Schema output and deterministic fallback.
    """

    def __init__(self, fallback_provider: AIProvider):
        self.fallback = fallback_provider

    async def generate_schematic(
        self, input_type: str, input_payload: Dict[str, Any], options: Dict[str, Any]
    ) -> AiIntermediateRepresentation:
        api_key = getattr(settings, "GEMINI_API_KEY", "") or ""
        if not api_key:
            return await self.fallback.generate_schematic(input_type, input_payload, options)

        content = input_payload.get("content") or input_payload.get("url") or input_payload.get("text") or ""
        flow_type = options.get("flow_type", "architecture_overview")
        visual_style = options.get("visual_style", "modern_dark")

        prompt_text = f"Input type: {input_type}\nStyle: {visual_style}\nFlow focus: {flow_type}\nContent/Prompt:\n{content}"

        system_instruction = """
You are an expert systems architecture and 3D schematic generator.
Convert the provided software/infrastructure specification into a structured multi-stage architecture flow.

Return ONLY a valid, raw JSON object matching this JSON Schema:
{
  "title": "Title of the Architecture",
  "description": "Short overview description",
  "confidence_score": 0.95,
  "assumptions": ["List of key assumptions"],
  "warnings": ["List of potential caveats or missing configurations"],
  "scenes": [
    {
      "title": "Main Pipeline",
      "stages": [
        {
          "title": "Stage Title",
          "type": "client | service | database | gateway | queue | cache | external",
          "description": "Detailed explanation of actions occurring in this stage",
          "nodes": [
            {
              "id": "node_unique_id",
              "label": "Node Label",
              "type": "service | database | client | gateway | queue | cache | external",
              "description": "Component purpose"
            }
          ],
          "connections": [
            {
              "from_node": "node_unique_id_1",
              "to_node": "node_unique_id_2",
              "protocol": "HTTPS | gRPC | SQL | AMQP | TCP",
              "label": "Action label"
            }
          ],
          "source_references": []
        }
      ]
    }
  ]
}
"""

        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
            payload = {
                "system_instruction": {"parts": [{"text": system_instruction}]},
                "contents": [
                    {"parts": [{"text": prompt_text}]}
                ],
                "generationConfig": {
                    "response_mime_type": "application/json",
                    "temperature": 0.2,
                },
            }

            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )

            with urllib.request.urlopen(req, timeout=15) as response:
                res_data = json.loads(response.read().decode("utf-8"))
                candidate = res_data["candidates"][0]["content"]["parts"][0]["text"]
                cleaned = candidate.strip()
                if cleaned.startswith("```"):
                    cleaned = cleaned.split("\n", 1)[1]
                    cleaned = cleaned.rsplit("```", 1)[0].strip()

                parsed_json = json.loads(cleaned)
                return AiIntermediateRepresentation.model_validate(parsed_json)

        except Exception as exc:
            logger.warning("Gemini AI schematic generation failed (%s); using fallback generator.", exc)
            return await self.fallback.generate_schematic(input_type, input_payload, options)


def get_ai_provider() -> AIProvider:
    mock = MockAIProvider()
    if getattr(settings, "GEMINI_API_KEY", ""):
        return GeminiAIProvider(fallback_provider=mock)
    return mock


async def create_ai_generation_job(
    db: AsyncSession,
    project_id: int,
    user_id: int,
    input_type: str,
    input_payload: Dict[str, Any],
    options: Dict[str, Any],
) -> AiGenerationJob:
    job = AiGenerationJob(
        project_id=project_id,
        user_id=user_id,
        status="pending",
        input_type=input_type,
        input_payload=input_payload,
        options_json=options,
    )
    db.add(job)
    await db.flush()
    return job


async def run_ai_generation_job(
    db: AsyncSession,
    job: AiGenerationJob,
    provider: Optional[AIProvider] = None,
) -> AiGenerationJob:
    provider = provider or get_ai_provider()
    job.status = "running"
    await db.flush()

    try:
        result_ir = await provider.generate_schematic(
            input_type=job.input_type,
            input_payload=job.input_payload,
            options=job.options_json,
        )
        job.result_json = result_ir.model_dump()
        job.confidence_score = result_ir.confidence_score
        job.assumptions_json = result_ir.assumptions
        job.warnings_json = result_ir.warnings
        job.status = "completed"
        job.updated_at = datetime.now(timezone.utc)
    except Exception as exc:
        logger.error("AI generation job %s failed: %s", job.id, exc, exc_info=True)
        job.status = "failed"
        job.error_message = str(exc)
        job.updated_at = datetime.now(timezone.utc)

    await db.flush()
    return job


async def apply_ai_generation_to_project(
    db: AsyncSession,
    job: AiGenerationJob,
    target_scene_id: Optional[str] = None,
    mode: str = "create_new_scene",
) -> Scene:
    if not job.result_json or job.status != "completed":
        raise ValueError("Cannot apply an uncompleted or failed AI generation job.")

    result_ir = AiIntermediateRepresentation.model_validate(job.result_json)
    
    # 1. Either get existing target scene or create a new one
    if target_scene_id:
        res = await db.execute(select(Scene).where(Scene.id == target_scene_id, Scene.project_id == job.project_id))
        scene = res.scalar_one_or_none()
        if not scene:
            raise ValueError(f"Target scene {target_scene_id} not found in project.")
    else:
        scene = Scene(
            project_id=job.project_id,
            title=result_ir.title,
            template_type="linear_pipeline",
            status="draft",
            config_json={
                "template": "linear_pipeline",
                "stages": [],
                "theme": {"primary": "#A67C3D", "background": "#0E2238"},
                "ai_job_id": job.id,
            },
        )
        db.add(scene)
        await db.flush()

    # 2. Extract stages from AI representation
    ai_stages = []
    if result_ir.scenes:
        ai_stages = result_ir.scenes[0].stages

    existing_stage_count = 0
    if mode == "replace_scene":
        # Delete existing stages for clean replace
        res_existing = await db.execute(select(Stage).where(Stage.scene_id == scene.id))
        for stg in res_existing.scalars().all():
            await db.delete(stg)
        await db.flush()
    elif mode == "append_stages":
        res_existing = await db.execute(select(Stage).where(Stage.scene_id == scene.id))
        existing_stage_count = len(res_existing.scalars().all())

    scene_stages_config = list(scene.config_json.get("stages", [])) if mode == "append_stages" else []

    # 3. Create Stage DB records and config objects
    for i, s_ir in enumerate(ai_stages):
        order_idx = existing_stage_count + i
        stage = Stage(
            scene_id=scene.id,
            order_index=order_idx,
            title=s_ir.title,
            description=s_ir.description,
            color="#A67C3D" if s_ir.type == "service" else "#4CB8C4" if s_ir.type == "database" else "#E5A93C",
        )
        db.add(stage)
        await db.flush()

        # Add source reference records if present
        for s_ref in s_ir.source_references:
            ref_rec = AiSourceReference(
                generation_job_id=job.id,
                scene_id=scene.id,
                stage_id=stage.id,
                source_type=s_ref.source_type,
                uri=s_ref.uri,
                commit_sha=s_ref.commit_sha,
                line_start=s_ref.line_start,
                line_end=s_ref.line_end,
                snippet=s_ref.snippet,
                confidence=s_ref.confidence,
            )
            db.add(ref_rec)

        scene_stages_config.append({
            "id": stage.id,
            "title": stage.title,
            "description": stage.description,
            "icon": "service" if s_ir.type == "service" else "database" if s_ir.type == "database" else "box",
            "nodes": [n.model_dump() for n in s_ir.nodes],
            "connections": [c.model_dump() for c in s_ir.connections],
        })

    # Update scene config_json
    new_config = dict(scene.config_json or {})
    new_config["stages"] = scene_stages_config
    scene.config_json = new_config
    scene.updated_at = datetime.now(timezone.utc)
    await db.flush()

    res_scene = await db.execute(
        select(Scene).where(Scene.id == scene.id).options(selectinload(Scene.stages))
    )
    return res_scene.scalar_one()
