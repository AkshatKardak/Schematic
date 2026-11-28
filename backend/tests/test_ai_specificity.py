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


def test_node_with_same_id_in_two_stages_keeps_label_unchanged():
    """A node with the same id and label in two stages keeps its label unchanged."""
    ir = AiIntermediateRepresentation(
        title="Multi-stage Pipeline",
        description="Node appears across stages",
        scenes=[
            AiSceneIntermediate(
                title="Scene 1",
                stages=[
                    AiStageIntermediate(
                        title="Stage 1 Ingress",
                        type="gateway",
                        description="First stage",
                        nodes=[
                            StageNodeSchema(id="shared-gw", label="Kong API Gateway", type="gateway"),
                        ],
                        connections=[],
                    ),
                    AiStageIntermediate(
                        title="Stage 2 Processing",
                        type="service",
                        description="Second stage",
                        nodes=[
                            StageNodeSchema(id="shared-gw", label="Kong API Gateway", type="gateway"),
                        ],
                        connections=[],
                    ),
                ],
            )
        ],
    )
    repaired = validate_and_repair_specificity(ir)
    s1_node = repaired.scenes[0].stages[0].nodes[0]
    s2_node = repaired.scenes[0].stages[1].nodes[0]
    assert s1_node.label == "Kong API Gateway"
    assert s2_node.label == "Kong API Gateway"


def test_two_different_ids_sharing_label_get_disambiguated():
    """Two different ids sharing one label still get disambiguated."""
    ir = AiIntermediateRepresentation(
        title="Colliding Labels",
        description="Different IDs with identical label",
        scenes=[
            AiSceneIntermediate(
                title="Scene 1",
                stages=[
                    AiStageIntermediate(
                        title="Workers Stage",
                        type="service",
                        description="Worker stage",
                        nodes=[
                            StageNodeSchema(id="worker-primary", label="Payment Worker", type="service"),
                            StageNodeSchema(id="worker-secondary", label="Payment Worker", type="service"),
                        ],
                        connections=[],
                    )
                ],
            )
        ],
    )
    repaired = validate_and_repair_specificity(ir)
    n1 = repaired.scenes[0].stages[0].nodes[0]
    n2 = repaired.scenes[0].stages[0].nodes[1]
    assert n1.label == "Payment Worker"
    assert n2.label == "Payment Worker (Replica 2)"


def test_blocklisted_label_resolves_to_engineering_fallback():
    """A blocklisted label still resolves to the engineering fallback (PostgreSQL Primary Store (...))."""
    ir = AiIntermediateRepresentation(
        title="Database Blocklist",
        description="Blocklisted database label",
        scenes=[
            AiSceneIntermediate(
                title="Scene 1",
                stages=[
                    AiStageIntermediate(
                        title="Data Ingestion",
                        type="database",
                        description="Persistence stage",
                        nodes=[
                            StageNodeSchema(id="db-raw", label="Database", type="database"),
                        ],
                        connections=[],
                    )
                ],
            )
        ],
    )
    repaired = validate_and_repair_specificity(ir, domain="engineering")
    node = repaired.scenes[0].stages[0].nodes[0]
    assert node.label == "PostgreSQL Primary Store (Data Ingestion)"


def test_stage_titles_unique_and_under_26_chars_untouched():
    """A generated IR whose stage titles are unique and <= 26 chars passes through untouched."""
    titles = ["Edge Ingress Gateway", "Core Business Logic", "Relational Datastore"]
    for t in titles:
        assert len(t) <= 26

    ir = AiIntermediateRepresentation(
        title="Valid Stage Titles",
        description="Unique short stage titles",
        scenes=[
            AiSceneIntermediate(
                title="Scene 1",
                stages=[
                    AiStageIntermediate(
                        title=t,
                        type="service",
                        description="Stage desc",
                        nodes=[StageNodeSchema(id=f"n-{idx}", label=f"Node {idx}", type="service")],
                        connections=[],
                    )
                    for idx, t in enumerate(titles)
                ],
            )
        ],
    )
    repaired = validate_and_repair_specificity(ir)
    repaired_titles = [s.title for s in repaired.scenes[0].stages]
    assert repaired_titles == titles

