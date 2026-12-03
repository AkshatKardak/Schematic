import pytest
from app.services.health_score import (
    compute_health_score,
    BASE_HEALTH_SCORE,
    PENALTY_NO_STAGES,
    PENALTY_SINGLE_STAGE,
    PENALTY_TOO_MANY_STAGES,
    PENALTY_DUPLICATE_TITLE,
    PENALTY_EMPTY_DESC,
    PENALTY_SHORT_DESC,
    PENALTY_MISSING_ICON,
    PENALTY_HIGH_VARIANCE,
)


def test_health_score_empty_scene():
    res = compute_health_score([])
    expected = BASE_HEALTH_SCORE - PENALTY_NO_STAGES  # 100 - 40 = 60
    assert res["score"] == expected
    assert res["stage_count"] == 0
    assert any(f["category"] == "structure" and f["type"] == "error" for f in res["findings"])


def test_health_score_single_stage_ideal():
    stage = {
        "id": "s1",
        "title": "Ingress Pipeline",
        "description": "Valid descriptive text with more than fifteen characters.",
        "icon": "icon_gateway",
    }
    res = compute_health_score([stage])
    expected = BASE_HEALTH_SCORE - PENALTY_SINGLE_STAGE  # 100 - 20 = 80
    assert res["score"] == expected
    assert res["stage_count"] == 1


def test_health_score_single_stage_incomplete():
    stage = {
        "id": "s1",
        "title": "Ingress",
        "description": "",
        "icon": None,
    }
    res = compute_health_score([stage])
    # 100 - 20 (single) - 15 (empty desc) - 5 (missing icon) = 60
    expected = BASE_HEALTH_SCORE - PENALTY_SINGLE_STAGE - PENALTY_EMPTY_DESC - PENALTY_MISSING_ICON
    assert res["score"] == expected
    assert res["score"] == 60


def test_health_score_ideal_multi_stage():
    stages = [
        {
            "id": "s1",
            "title": "Client Ingress",
            "description": "Handles TLS termination and JWT validation.",
            "icon": "client_icon",
        },
        {
            "id": "s2",
            "title": "Service Processor",
            "description": "Executes core transactional business logic.",
            "icon": "service_icon",
        },
    ]
    res = compute_health_score(stages)
    assert res["score"] == 100
    assert res["stage_count"] == 2
    assert len(res["findings"]) == 0


def test_health_score_duplicate_titles():
    stages = [
        {
            "id": "s1",
            "title": "Processing Stage",
            "description": "Handles data transformation tasks properly.",
            "icon": "icon1",
        },
        {
            "id": "s2",
            "title": "Processing Stage",  # Duplicate title
            "description": "Handles subsequent data transformation tasks.",
            "icon": "icon2",
        },
    ]
    res = compute_health_score(stages)
    expected = BASE_HEALTH_SCORE - PENALTY_DUPLICATE_TITLE  # 100 - 10 = 90
    assert res["score"] == expected
    assert any(f["category"] == "clarity" and "duplicate" in f["message"].lower() for f in res["findings"])


def test_health_score_too_many_stages():
    stages = [
        {
            "id": f"s{i}",
            "title": f"Stage {i}",
            "description": f"Description for stage number {i} with sufficient text.",
            "icon": "icon_std",
        }
        for i in range(1, 12)  # 11 stages > 10 threshold
    ]
    res = compute_health_score(stages)
    expected = BASE_HEALTH_SCORE - PENALTY_TOO_MANY_STAGES  # 100 - 10 = 90
    assert res["score"] == expected
    assert any(f["category"] == "structure" and "11 stages" in f["message"] for f in res["findings"])


def test_health_score_high_description_variance():
    stages = [
        {
            "id": "s1",
            "title": "Short",
            "description": "Brief description text.",  # ~23 chars
            "icon": "icon1",
        },
        {
            "id": "s2",
            "title": "Medium",
            "description": "A relatively standard description with moderate length.",  # ~55 chars
            "icon": "icon2",
        },
        {
            "id": "s3",
            "title": "Extremely Long",
            "description": "This is an extraordinarily long description designed to create high variance in length across stages. " * 6,  # ~600 chars
            "icon": "icon3",
        },
    ]
    res = compute_health_score(stages)
    expected = BASE_HEALTH_SCORE - PENALTY_HIGH_VARIANCE  # 100 - 10 = 90
    assert res["score"] == expected
    assert any(f["category"] == "readability" for f in res["findings"])


def test_health_score_graph_checks_spof_unauth_and_disconnected():
    nodes = [
        {"id": "gw", "label": "Edge Gateway", "node_type": "gateway", "redundancy": 2, "is_public": True, "has_auth": False},
        {"id": "api", "label": "Core API", "node_type": "service", "redundancy": 1, "is_public": False, "has_auth": True},
        {"id": "db", "label": "Orders DB", "node_type": "database", "redundancy": 1, "is_public": False, "has_auth": True},
        {"id": "orphan", "label": "Orphan Worker", "node_type": "service", "redundancy": 2, "is_public": False, "has_auth": True},
    ]
    edges = [
        {"from_node_id": "gw", "to_node_id": "api", "protocol": "HTTPS"},
        {"from_node_id": "api", "to_node_id": "db", "protocol": "SQL"},
    ]
    res = compute_health_score([], nodes=nodes, edges=edges)
    assert res["method"] == "deterministic_graph_checks"
    assert res["score"] < 80
    messages = " ".join(f["message"] for f in res["findings"])
    assert "Edge Gateway" in messages
    assert "Core API" in messages
    assert "Orders DB" in messages
    assert "Orphan Worker" in messages

    # Adding redundancy + auth + edge restores healthy score
    healthy_nodes = [
        {"id": "gw", "label": "Edge Gateway", "node_type": "gateway", "redundancy": 2, "is_public": True, "has_auth": True},
        {"id": "api", "label": "Core API", "node_type": "service", "redundancy": 2, "is_public": False, "has_auth": True},
        {"id": "db", "label": "Orders DB", "node_type": "database", "redundancy": 2, "is_public": False, "has_auth": True},
        {"id": "orphan", "label": "Background Worker", "node_type": "service", "redundancy": 2, "is_public": False, "has_auth": True},
    ]
    healthy_edges = edges + [{"from_node_id": "api", "to_node_id": "orphan", "protocol": "AMQP"}]
    healthy = compute_health_score([], nodes=healthy_nodes, edges=healthy_edges)
    assert healthy["score"] == 100
    assert healthy["findings"] == []
