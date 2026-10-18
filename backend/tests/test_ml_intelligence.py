"""Tests for the Schematic ML Architecture Intelligence Engine."""
import pytest
from httpx import AsyncClient
from app.ml import analyze_architecture, TopologyGraphAnalyzer, ArchitectureNode, ArchitectureEdge


def test_topology_graph_analyzer_spof_detection():
    # Linear chain with a bottleneck node in the middle
    nodes = [
        ArchitectureNode(id="n1", title="Client Ingress", role="ingress", is_public=True),
        ArchitectureNode(id="n2", title="API Gateway", role="service", redundancy=1),
        ArchitectureNode(id="n3", title="Order DB", role="database", redundancy=1),
    ]
    edges = [
        ArchitectureEdge(source_id="n1", target_id="n2"),
        ArchitectureEdge(source_id="n2", target_id="n3"),
    ]

    analyzer = TopologyGraphAnalyzer(nodes, edges)
    analysis = analyzer.analyze()

    assert len(analysis.spof_nodes) >= 1
    spof_ids = [s["node_id"] for s in analysis.spof_nodes]
    assert "n2" in spof_ids  # n2 is an articulation point with redundancy=1


def test_topology_security_audit():
    # Direct public access to database without gateway
    nodes = [
        ArchitectureNode(id="n1", title="Public Web Ingress", role="ingress", is_public=True, has_auth=False),
        ArchitectureNode(id="n2", title="PostgreSQL Production", role="database"),
    ]
    edges = [
        ArchitectureEdge(source_id="n1", target_id="n2", protocol="tcp", encrypted=False),
    ]

    analyzer = TopologyGraphAnalyzer(nodes, edges)
    analysis = analyzer.analyze()

    assert len(analysis.security_violations) >= 2
    categories = [v["category"] for v in analysis.security_violations]
    assert "authentication" in categories
    assert "boundary_leak" in categories


@pytest.mark.asyncio
async def test_ml_api_endpoints(client: AsyncClient):
    reg = await client.post("/api/v1/auth/register", json={
        "email": "ml_test_user@example.com",
        "password": "password123",
        "name": "ML Tester",
    })
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    stages = [
        {"id": "s1", "title": "Anycast Edge Ingress", "icon": "shield"},
        {"id": "s2", "title": "Kafka Message Broker", "icon": "layers", "redundancy": 1},
        {"id": "s3", "title": "Postgres Primary", "icon": "database", "redundancy": 1},
    ]

    # 1. Test /api/ai/analyze-topology
    res = await client.post(
        "/api/ai/analyze-topology",
        headers=headers,
        json={"stages": stages},
    )
    assert res.status_code == 200
    data = res.json()
    assert "reliability_score" in data
    assert "security_score" in data
    assert "spof_nodes" in data
    assert "recommendations" in data

    # 2. Test /api/ai/query-copilot
    query_res = await client.post(
        "/api/ai/query-copilot",
        headers=headers,
        json={"query": "Where are the single points of failure in this architecture?", "stages": stages},
    )
    assert query_res.status_code == 200
    qdata = query_res.json()
    assert "answer" in qdata
    assert "highlight_node_ids" in qdata
