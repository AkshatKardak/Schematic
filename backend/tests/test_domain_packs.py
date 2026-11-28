"""Tests for Domain Packs: engineering and business_process packs."""
import json
import pytest
from pathlib import Path

from app.services.ai.domain_packs import (
    get_domain_pack,
    stage_color,
    ENGINEERING,
    BUSINESS_PROCESS,
)
from app.services.ai.providers import (
    build_system_prompt,
    SYSTEM_PROMPT_SCHEMA,
    validate_and_repair_specificity,
    CompositeAIProvider,
    AiIntermediateRepresentation,
    AiSceneIntermediate,
    AiStageIntermediate,
    StageNodeSchema,
    StageConnectionSchema,
)


def test_get_domain_pack_fallbacks():
    """get_domain_pack(None), get_domain_pack(''), get_domain_pack('nonsense') all return engineering."""
    assert get_domain_pack(None).key == "engineering"
    assert get_domain_pack("").key == "engineering"
    assert get_domain_pack("nonsense").key == "engineering"
    assert get_domain_pack("ENGINEERING").key == "engineering"
    assert get_domain_pack("business_process").key == "business_process"
    assert get_domain_pack("BUSINESS_PROCESS").key == "business_process"


def test_build_system_prompt_business_process_content():
    """build_system_prompt('business_process') contains approval and Batch, and does not contain Kafka or gRPC."""
    prompt = build_system_prompt("business_process")
    assert "approval" in prompt.lower()
    assert "Batch" in prompt
    assert "Kafka" not in prompt and "kafka" not in prompt
    assert "gRPC" not in prompt and "grpc" not in prompt


def test_build_system_prompt_engineering_byte_identical():
    """build_system_prompt('engineering') is byte-identical to SYSTEM_PROMPT_SCHEMA."""
    assert build_system_prompt("engineering") == SYSTEM_PROMPT_SCHEMA


def test_repair_business_process_generic_label():
    """Repair on a business-process IR with label 'Step' produces 'Approval Queue ({stage})'-style output, not a Postgres label."""
    ir = AiIntermediateRepresentation(
        title="Loan Workflow",
        description="Business process test",
        scenes=[
            AiSceneIntermediate(
                title="Loan Approval",
                stages=[
                    AiStageIntermediate(
                        title="Underwriter Review",
                        type="approval",
                        description="Approval stage",
                        nodes=[
                            StageNodeSchema(id="step_node", label="Step", type="approval"),
                        ],
                        connections=[],
                    )
                ],
            )
        ],
    )
    repaired = validate_and_repair_specificity(ir, domain="business_process")
    node = repaired.scenes[0].stages[0].nodes[0]
    assert "Approval Queue (Underwriter Review)" in node.label
    assert "PostgreSQL" not in node.label


def test_repair_dedupe_same_id_across_stages_preserves_label():
    """Repair on a node repeated in two stages with the same id keeps its label unchanged (the dedupe fix)."""
    fixture_path = Path(__file__).parent / "fixtures" / "business_process_scene.json"
    with open(fixture_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    ir = AiIntermediateRepresentation.model_validate(data)
    repaired = validate_and_repair_specificity(ir, domain="business_process")

    # In the fixture, credit_bureau is in stage 1 (Eligibility Check) and stage 2 (Underwriter Review)
    stage1 = repaired.scenes[0].stages[1]
    stage2 = repaired.scenes[0].stages[2]

    cb_stage1 = next(n for n in stage1.nodes if n.id == "credit_bureau")
    cb_stage2 = next(n for n in stage2.nodes if n.id == "credit_bureau")

    assert cb_stage1.label == "Credit Bureau Bureau API"
    assert cb_stage2.label == "Credit Bureau Bureau API"
    assert "Replica" not in cb_stage2.label


def test_repair_dedupe_different_ids_same_label_disambiguates():
    """Repair on two different ids sharing one label still disambiguates."""
    ir = AiIntermediateRepresentation(
        title="Parallel Approvals",
        description="Two distinct roles sharing label",
        scenes=[
            AiSceneIntermediate(
                title="Reviews",
                stages=[
                    AiStageIntermediate(
                        title="Triage",
                        type="approval",
                        nodes=[
                            StageNodeSchema(id="approver_primary", label="Loan Underwriter", type="actor"),
                            StageNodeSchema(id="approver_secondary", label="Loan Underwriter", type="actor"),
                        ],
                        connections=[],
                    )
                ],
            )
        ],
    )
    repaired = validate_and_repair_specificity(ir, domain="business_process")
    nodes = repaired.scenes[0].stages[0].nodes
    assert nodes[0].label == "Loan Underwriter"
    assert nodes[1].label == "Loan Underwriter (Replica 2)"


def test_stage_color_business_process():
    """stage_color('business_process', 'approval') == '#E5A93C'."""
    assert stage_color("business_process", "approval") == "#E5A93C"
    assert stage_color("business_process", "intake") == "#4CB8C4"
    assert stage_color("business_process", "validation") == "#A67C3D"
    assert stage_color("business_process", "execution") == "#6E8B5C"
    assert stage_color("business_process", "notification") == "#C9D6E3"
    assert stage_color("business_process", "archive") == "#8A97A6"
    assert stage_color("business_process", "unknown") == "#E5A93C"


@pytest.mark.asyncio
async def test_structured_input_forces_engineering():
    """A structured input (input_type='docker_compose') with domain='business_process' still routes to the parser and returns provider_used='deterministic_parser'."""
    provider = CompositeAIProvider()
    compose_content = """version: '3.8'
services:
  web:
    image: nginx:latest
  db:
    image: postgres:15
"""
    ir = await provider.generate_schematic(
        input_type="docker_compose",
        input_payload={"content": compose_content},
        options={"domain": "business_process"},
    )
    assert ir.provider_used == "deterministic_parser"
