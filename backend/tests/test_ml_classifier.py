"""Tests for Machine Learning Failure-Critical Node Classifier (Fix 7)."""
import pytest
from sklearn.ensemble import GradientBoostingClassifier

from app.ml.classifier import get_classifier, predict_node_criticality
from app.ml.graph_intelligence import (
    ArchitectureNode,
    ArchitectureEdge,
    TopologyGraphAnalyzer,
    compute_betweenness_centrality,
)
from app.ml import analyze_architecture


def test_failure_critical_model_loading():
    """Verify that the trained joblib artifact is loaded as a GradientBoostingClassifier."""
    clf = get_classifier()
    assert clf is not None
    assert isinstance(clf, GradientBoostingClassifier)
    assert hasattr(clf, "predict_proba")
    assert clf.n_features_in_ == 8


def test_failure_critical_inference_on_architecture():
    """
    Asserts:
    1. Middle articulation point with redundancy=1 is flagged as failure-critical.
    2. Prediction returns probabilities in [0.0, 1.0].
    3. Informative risk factors are extracted.
    """
    nodes = [
        ArchitectureNode(id="ingress", title="Public Web Ingress", role="ingress", is_public=True, has_auth=True),
        ArchitectureNode(id="gateway", title="Core API Gateway", role="service", redundancy=1),
        ArchitectureNode(id="database", title="PostgreSQL Master", role="database", redundancy=1),
    ]
    edges = [
        ArchitectureEdge(source_id="ingress", target_id="gateway"),
        ArchitectureEdge(source_id="gateway", target_id="database"),
    ]

    analyzer = TopologyGraphAnalyzer(nodes, edges)
    analysis = analyzer.analyze()

    predictions = predict_node_criticality(nodes, analysis)
    assert len(predictions) == 3

    pred_by_id = {p["node_id"]: p for p in predictions}

    # Gateway is an articulation point with redundancy 1 -> failure critical
    gw_pred = pred_by_id["gateway"]
    assert gw_pred["is_failure_critical"] is True
    assert 0.5 <= gw_pred["failure_probability"] <= 1.0
    assert 0.5 <= gw_pred["confidence"] <= 1.0
    assert any("redundancy" in r.lower() for r in gw_pred["risk_factors"])

    # Features map is included in response
    assert "pagerank" in gw_pred["features"]
    assert "betweenness" in gw_pred["features"]


def test_failure_critical_resilient_mesh_low_risk():
    """Multi-replica cluster nodes with low betweenness should have low failure probability."""
    nodes = [
        ArchitectureNode(id="n1", title="App Replica 1", role="service", redundancy=3),
        ArchitectureNode(id="n2", title="App Replica 2", role="service", redundancy=3),
        ArchitectureNode(id="n3", title="App Replica 3", role="service", redundancy=3),
    ]
    edges = [
        ArchitectureEdge(source_id="n1", target_id="n2"),
        ArchitectureEdge(source_id="n2", target_id="n3"),
        ArchitectureEdge(source_id="n3", target_id="n1"),
    ]

    analyzer = TopologyGraphAnalyzer(nodes, edges)
    analysis = analyzer.analyze()

    predictions = predict_node_criticality(nodes, analysis)
    for p in predictions:
        assert p["is_failure_critical"] is False
        assert p["failure_probability"] < 0.5


def test_analyze_architecture_returns_ml_predictions():
    """Verify high-level analyze_architecture integrates ML failure predictions."""
    stages = [
        {"id": "stg_1", "title": "CDN Edge", "redundancy": 2},
        {"id": "stg_2", "title": "Orchestrator", "redundancy": 1},
        {"id": "stg_3", "title": "Store DB", "redundancy": 1},
    ]

    result = analyze_architecture(stages)
    assert "ml_failure_predictions" in result
    assert isinstance(result["ml_failure_predictions"], list)
    assert len(result["ml_failure_predictions"]) == 3

    for p in result["ml_failure_predictions"]:
        assert "node_id" in p
        assert "is_failure_critical" in p
        assert "failure_probability" in p
        assert "confidence" in p
        assert "risk_factors" in p
        assert "model_version" in p


def test_prediction_logs_and_returns_model_version(caplog):
    """Assert model version is logged with each prediction and returned in prediction payloads."""
    import logging
    caplog.set_level(logging.INFO)

    nodes = [
        ArchitectureNode(id="gw", title="Gateway", redundancy=1),
    ]
    edges = []
    analyzer = TopologyGraphAnalyzer(nodes, edges)
    analysis = analyzer.analyze()

    predictions = predict_node_criticality(nodes, analysis)
    assert len(predictions) == 1
    assert "model_version" in predictions[0]
    assert predictions[0]["model_version"] == "1.1.0"

    # Assert model version appears in log records
    matching_logs = [
        r for r in caplog.records
        if "ML failure prediction" in r.message and "model_version=1.1.0" in r.message
    ]
    assert len(matching_logs) >= 1


def test_serving_and_training_paths_compute_identical_betweenness():
    """Assert that the serving path and the training path compute betweenness identically for any architecture."""
    node_ids = ["ingress", "gateway", "service_a", "sink_1", "sink_2"]
    adj_int = {
        0: [1],
        1: [2, 4],
        2: [3],
        3: [],
        4: [],
    }
    # Training path calculation
    bw_training = compute_betweenness_centrality(len(node_ids), adj_int)

    # Serving path calculation
    nodes = [
        ArchitectureNode(id=nid, title=nid.title(), role="service") for nid in node_ids
    ]
    edges = [
        ArchitectureEdge(source_id="ingress", target_id="gateway"),
        ArchitectureEdge(source_id="gateway", target_id="service_a"),
        ArchitectureEdge(source_id="service_a", target_id="sink_1"),
        ArchitectureEdge(source_id="gateway", target_id="sink_2"),
    ]
    analyzer = TopologyGraphAnalyzer(nodes, edges)
    analysis = analyzer.analyze()
    predictions = predict_node_criticality(nodes, analysis)

    pred_features_by_id = {p["node_id"]: p["features"] for p in predictions}

    for i, nid in enumerate(node_ids):
        training_val = bw_training[i]
        serving_val = pred_features_by_id[nid]["betweenness"]
        assert serving_val == training_val, (
            f"Mismatch for node '{nid}': serving got {serving_val}, training got {training_val}"
        )
