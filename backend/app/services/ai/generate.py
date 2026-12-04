import logging
from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models.ai_generation import AiGenerationJob, AiSourceReference
from app.models.scene import Scene
from app.models.stage import Stage
from app.schemas.ai_generation import (
    AiIntermediateRepresentation,
    StageNodeSchema,
    StageConnectionSchema,
)
from app.services.ai.providers import (
    AIProvider,
    CompositeAIProvider,
)
from app.services.ai.domain_packs import stage_color
from app.services.graph_service import sync_scene_graph
from app.services.ai_scene_generation import (
    GeneratedNode,
    GeneratedEdge,
    GeneratedStage,
    GeneratedSceneConfig,
)

logger = logging.getLogger(__name__)

# Canonical singleton provider
_default_provider = CompositeAIProvider()


def get_unified_ai_provider() -> AIProvider:
    return _default_provider


async def generate_schematic_ir(
    input_type: str,
    input_payload: Dict[str, Any],
    options: Dict[str, Any],
    provider: Optional[AIProvider] = None,
) -> AiIntermediateRepresentation:
    """Core entry point for generating architectural schematic intermediate representation."""
    if options.get("story_mode") and provider is None and input_type in {"natural_language", "text", ""}:
        from app.services.ai.story_chain import StoryChainOrchestrator
        from app.services.story_mapper import story_to_ir

        content = str(input_payload.get("content") or input_payload.get("text") or "").strip()
        chain_res = await StoryChainOrchestrator().generate_story(content)
        return story_to_ir(
            chain_res.story,
            provider_used=chain_res.provider_used,
            fallback_reason=chain_res.fallback_reason,
            used_fallback=chain_res.used_fallback,
        )

    p = provider or get_unified_ai_provider()
    return await p.generate_schematic(input_type, input_payload, options)


async def generate_3d_scene_config_with_meta(
    prompt: str,
    provider: Optional[AIProvider] = None,
    expert_mode: bool = False,
) -> tuple[GeneratedSceneConfig, Dict[str, Any]]:
    """
    Generate a 3D scene configuration with provenance metadata.
    Default mode generates a vivid plain-English story via the 5-step fallback chain;
    expert_mode=True uses the engineering pipeline cleanly.
    """
    if not expert_mode and provider is None:
        from app.services.ai.story_chain import StoryChainOrchestrator
        from app.services.story_mapper import story_to_scene_config

        chain_res = await StoryChainOrchestrator().generate_story(prompt)
        cfg_dict = story_to_scene_config(chain_res.story)
        return (
            GeneratedSceneConfig.model_validate(cfg_dict),
            {
                "provider_used": chain_res.provider_used,
                "fallback_reason": chain_res.fallback_reason,
                "used_fallback": chain_res.used_fallback,
                "notice": chain_res.notice,
            },
        )

    ir = await generate_schematic_ir(
        input_type="natural_language",
        input_payload={"content": prompt},
        options={"visual_style": "modern_dark", "flow_type": "architecture_overview"},
        provider=provider,
    )

    cfg = await _ir_to_generated_scene_config(ir)
    meta = {
        "provider_used": ir.provider_used,
        "fallback_reason": ir.fallback_reason,
        "used_fallback": bool(ir.used_fallback),
        "notice": "Made with the backup helper" if ir.used_fallback else None,
    }
    return cfg, meta


async def generate_3d_scene_config(
    prompt: str,
    provider: Optional[AIProvider] = None,
    expert_mode: bool = False,
) -> GeneratedSceneConfig:
    """
    Consolidated 3D spatial scene config generator.
    Converts prompt through unified provider and positions nodes across 3D coordinates.
    """
    cfg, _ = await generate_3d_scene_config_with_meta(
        prompt, provider=provider, expert_mode=expert_mode
    )
    return cfg


async def _ir_to_generated_scene_config(ir: AiIntermediateRepresentation) -> GeneratedSceneConfig:

    color_map = {
        "client": "#C9D6E3",
        "gateway": "#B55239",
        "service": "#A67C3D",
        "database": "#4CB8C4",
        "cache": "#6E8B5C",
        "queue": "#E5A93C",
        "sensor": "#4CB8C4",
        "auth": "#A67C3D",
        "external": "#8F9CA8",
    }

    raw_nodes: Dict[str, StageNodeSchema] = {}
    raw_edges: List[StageConnectionSchema] = []
    generated_stages: List[GeneratedStage] = []

    if ir.scenes and ir.scenes[0].stages:
        for idx, stage in enumerate(ir.scenes[0].stages):
            stage_focus_ids: List[str] = []
            for n in stage.nodes:
                if n.id not in raw_nodes:
                    raw_nodes[n.id] = n
                stage_focus_ids.append(n.id)
            for c in stage.connections:
                raw_edges.append(c)

            generated_stages.append(
                GeneratedStage(
                    id=f"stg_{idx + 1}",
                    title=stage.title,
                    description=stage.description or stage.title,
                    order=idx + 1,
                    focus_node_ids=stage_focus_ids,
                )
            )

    nodes_list = list(raw_nodes.values())
    total_nodes = max(len(nodes_list), 1)

    generated_nodes: List[GeneratedNode] = []
    for i, n in enumerate(nodes_list):
        # 3D spatial layout: spread across X (-12 to 12), slight Y offset, depth in Z
        x_pos = round(-12.0 + (24.0 * i / (total_nodes - 1 if total_nodes > 1 else 1)), 2)
        y_pos = round(2.0 if i % 2 == 0 else -1.0, 2)
        z_pos = round(-i * 6.0, 2)
        node_color = color_map.get(n.type, "#4CB8C4")

        generated_nodes.append(
            GeneratedNode(
                id=n.id,
                label=n.label,
                type=n.type,
                position=[x_pos, y_pos, z_pos],
                color=node_color,
            )
        )

    # Deduplicate edges
    seen_edges = set()
    generated_edges: List[GeneratedEdge] = []
    for e in raw_edges:
        edge_key = (e.from_node, e.to_node, e.label or "")
        if edge_key not in seen_edges:
            seen_edges.add(edge_key)
            generated_edges.append(
                GeneratedEdge(
                    from_node=e.from_node,
                    to_node=e.to_node,
                    label=e.label or e.protocol or "Flow",
                    animated=True,
                )
            )

    return GeneratedSceneConfig(
        title=ir.title,
        description=ir.description or ir.title,
        nodes=generated_nodes,
        edges=generated_edges,
        stages=generated_stages,
    )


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
    job.status = "running"
    await db.flush()

    import time
    t0 = time.perf_counter()
    status_str = "completed"
    result_ir = None
    try:
        result_ir = await generate_schematic_ir(
            input_type=job.input_type,
            input_payload=job.input_payload,
            options=job.options_json,
            provider=provider,
        )
        job.result_json = result_ir.model_dump()
        job.confidence_score = result_ir.confidence_score
        job.assumptions_json = result_ir.assumptions
        job.warnings_json = result_ir.warnings
        job.status = "completed"
        job.updated_at = datetime.now(timezone.utc)
    except Exception as exc:
        status_str = "failed"
        logger.error("AI generation job %s failed: %s", job.id, exc, exc_info=True)
        job.status = "failed"
        job.error_message = str(exc)
        job.updated_at = datetime.now(timezone.utc)
    finally:
        dur = time.perf_counter() - t0
        try:
            from app.core.metrics import record_ai_request, record_ai_fallback
            provider_name = result_ir.metadata.provider if result_ir and result_ir.metadata else "unknown"
            record_ai_request(fmt=job.input_type, provider=provider_name, status=status_str, duration=dur)
            if result_ir and result_ir.metadata and result_ir.metadata.used_fallback:
                record_ai_fallback(
                    attempted="primary",
                    fallback=result_ir.metadata.provider,
                    reason=result_ir.metadata.fallback_reason or "rate_limit_or_unavailable",
                )
        except Exception:
            pass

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
        res_existing = await db.execute(select(Stage).where(Stage.scene_id == scene.id))
        for stg in res_existing.scalars().all():
            await db.delete(stg)
        await db.flush()
    elif mode == "append_stages":
        res_existing = await db.execute(select(Stage).where(Stage.scene_id == scene.id))
        existing_stage_count = len(res_existing.scalars().all())

    scene_stages_config = list(scene.config_json.get("stages", [])) if mode == "append_stages" else []

    # 3. Create Stage DB records and config objects
    domain = (job.options_json or {}).get("domain", "engineering")
    for i, s_ir in enumerate(ai_stages):
        order_idx = existing_stage_count + i
        stage = Stage(
            scene_id=scene.id,
            order_index=order_idx,
            title=s_ir.title,
            description=s_ir.description,
            color=stage_color(domain, s_ir.type),
        )
        db.add(stage)
        await db.flush()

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

    new_config = dict(scene.config_json or {})
    new_config["stages"] = scene_stages_config
    scene.config_json = new_config
    scene.updated_at = datetime.now(timezone.utc)
    await db.flush()
    await sync_scene_graph(db, scene)

    res_scene = await db.execute(
        select(Scene)
        .where(Scene.id == scene.id)
        .options(selectinload(Scene.stages), selectinload(Scene.nodes), selectinload(Scene.edges))
    )
    return res_scene.scalar_one()
