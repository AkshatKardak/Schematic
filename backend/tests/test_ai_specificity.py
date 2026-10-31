"""Tests for AI generation specificity, JSON repairing, and template synthesis (C2)."""
import json
import pytest
from app.services.ai.providers import (
    validate_and_repair_specificity,
    repair_json_string,
    TemplateProvider,
    AiIntermediateRepresentation,
    AiSceneIntermediate,
    AiStageIntermediate,
    StageNodeSchema,
    StageConnectionSchema,
    BLOCKLIST_GENERIC_LABELS,
)


def test_validate_and_repair_replaces_generic_labels():
    """Ensure generic blocklist names (e.g. 'Database', 'Service') are replaced with concrete names."""
    ir = AiIntermediateRepresentation(
        title="Generic Test System",
        description="A test architecture with generic labels",
        scenes=[
            AiSceneIntermediate(
                title="Scene 1",
                stages=[
                    AiStageIntermediate(
                        title="Stage 1",
                        type="client",
                        description="Ingress stage",
                        nodes=[
                            StageNodeSchema(id="n1", label="Frontend", type="client"),
                            StageNodeSchema(id="n2", label="Service", type="service"),
                            StageNodeSchema(id="n3", label="Database", type="database"),
                        ],
                        connections=[
                            StageConnectionSchema(from_node="n1", to_node="n2", protocol="HTTP"),
                            StageConnectionSchema(from_node="n2", to_node="n3", protocol="SQL"),
                        ],
                    )
                ],
            )
        ],
    )

    repaired = validate_and_repair_specificity(ir)
    node_labels = {n.id: n.label for sc in repaired.scenes for s in sc.stages for n in s.nodes}

    # "Frontend" should become a concrete client (e.g., React SPA)
    assert node_labels["n1"] != "Frontend"
    assert "React" in node_labels["n1"] or "SPA" in node_labels["n1"] or "Client" in node_labels["n1"]

    # "Service" should be replaced
    assert node_labels["n2"] != "Service"
    assert any(tech in node_labels["n2"] for tech in ["API", "Gateway", "FastAPI", "Go", "Core"])

    # "Database" should become concrete PostgreSQL / CockroachDB
    assert node_labels["n3"] != "Database"
    assert any(tech in node_labels["n3"] for tech in ["PostgreSQL", "CockroachDB", "Primary"])


def test_validate_and_repair_disambiguates_duplicate_labels():
    """Duplicate node labels must be disambiguated with replica indicators."""
    ir = AiIntermediateRepresentation(
        title="Clustered Architecture",
        description="Architecture with multiple worker replicas",
        scenes=[
            AiSceneIntermediate(
                title="Scene 1",
                stages=[
                    AiStageIntermediate(
                        title="Worker Cluster",
                        type="service",
                        description="Cluster of worker services",
                        nodes=[
                            StageNodeSchema(id="w1", label="Celery Background Worker", type="service"),
                            StageNodeSchema(id="w2", label="Celery Background Worker", type="service"),
                            StageNodeSchema(id="w3", label="Celery Background Worker", type="service"),
                        ],
                        connections=[],
                    )
                ],
            )
        ],
    )

    repaired = validate_and_repair_specificity(ir)
    labels = [n.label for sc in repaired.scenes for s in sc.stages for n in s.nodes]

    assert labels[0] == "Celery Background Worker"
    assert labels[1] == "Celery Background Worker (Replica 2)"
    assert labels[2] == "Celery Background Worker (Replica 3)"


def test_repair_json_string_unclosed_and_fenced():
    """Test JSON repair handles markdown code fences, trailing commas, and unclosed brackets."""
    fenced = '```json\n{"title": "Test System", "stages": [{"title": "Stage 1", "nodes": []}]}\n```'
    parsed = json.loads(repair_json_string(fenced))
    assert parsed["title"] == "Test System"
    assert len(parsed["stages"]) == 1

    unclosed = '{"title": "Truncated Pipeline", "stages": [{"title": "Ingress", "nodes": [{"id": "n1", "label": "Client"}]}]'
    repaired_obj = json.loads(repair_json_string(unclosed))
    assert repaired_obj["title"] == "Truncated Pipeline"
    assert len(repaired_obj["stages"]) == 1
    assert repaired_obj["stages"][0]["nodes"][0]["id"] == "n1"

    trailing_comma = '{"title": "Comma Test", "items": [1, 2, 3,],}'
    comma_obj = json.loads(repair_json_string(trailing_comma))
    assert comma_obj["title"] == "Comma Test"
    assert comma_obj["items"] == [1, 2, 3]


@pytest.mark.asyncio
async def test_template_provider_domain_synthesizer():
    """Verify TemplateProvider creates distinct, rich, concrete topologies for different domains."""
    provider = TemplateProvider()

    domains = [
        ("Checkout & Stripe payment gateway", ["Stripe", "PostgreSQL", "Kafka"]),
        ("IoT edge telemetry and time-series analytics", ["MQTT", "TimescaleDB", "Flink"]),
        ("RAG question answering and vector search", ["Vector", "Qdrant", "Embedding"]),
        ("OAuth2 SSO and federated authentication", ["OAuth2", "Redis", "Token"]),
        ("Live video streaming with HLS and WebRTC", ["WebRTC", "HLS", "S3"]),
        ("Distributed microservices service mesh with Envoy", ["Envoy", "gRPC"]),
        ("Data Lakehouse query engine with Delta Lake and Spark", ["Spark", "Delta Lake", "Snowflake", "Debezium"]),
    ]

    for prompt, expected_keywords in domains:
        ir = await provider.generate_schematic("text", {"content": prompt}, {})
        assert len(ir.scenes) >= 1
        scene = ir.scenes[0]
        assert len(scene.stages) >= 3, f"Expected at least 3 stages for {prompt}, got {len(scene.stages)}"

        all_nodes = [node for s in scene.stages for node in s.nodes]
        assert len(all_nodes) >= 5, f"Expected at least 5 nodes for {prompt}, got {len(all_nodes)}"

        # Check for domain-specific keywords
        combined_text = " ".join([n.label + " " + (n.description or "") for n in all_nodes])
        matched_any = any(kw.lower() in combined_text.lower() for kw in expected_keywords)
        assert matched_any, f"Expected one of {expected_keywords} in {combined_text}"

        # No blocklisted generic terms as standalone labels
        for n in all_nodes:
            assert n.label.strip().lower() not in BLOCKLIST_GENERIC_LABELS, f"Generic label found: {n.label}"
