"""Machine Learning Failure-Critical Node Classifier.

Inference engine loading the trained Gradient-Boosted Decision Tree (GBDT) model
to predict component failure criticality from topological graph features.
"""
import json
import logging
from pathlib import Path
from typing import Any, Optional
import numpy as np
import joblib

logger = logging.getLogger(__name__)

MODEL_PATH = Path(__file__).resolve().parent / "models" / "failure_critical_model.joblib"
METADATA_PATH = Path(__file__).resolve().parent / "models" / "model_metadata.json"
_model_instance = None
_metadata_cache = None


def get_model_metadata() -> dict[str, Any]:
    """Load and cache model metadata from model_metadata.json."""
    global _metadata_cache
    if _metadata_cache is None:
        if METADATA_PATH.exists():
            try:
                with open(METADATA_PATH, "r", encoding="utf-8") as f:
                    _metadata_cache = json.load(f)
            except Exception as exc:
                logger.warning("Failed to load ML model metadata from %s: %s", METADATA_PATH, exc)
                _metadata_cache = {}
        else:
            logger.warning("ML model metadata artifact not found at %s", METADATA_PATH)
            _metadata_cache = {}
    return _metadata_cache


def get_model_version() -> str:
    """Return active model version identifier from metadata."""
    meta = get_model_metadata()
    return meta.get("version", "1.1.0")


def get_classifier():
    """Singleton loader for the trained scikit-learn failure-critical model."""
    global _model_instance
    if _model_instance is None:
        if MODEL_PATH.exists():
            try:
                _model_instance = joblib.load(MODEL_PATH)
                logger.info(
                    "Loaded trained failure-critical ML model from %s (version %s)",
                    MODEL_PATH,
                    get_model_version(),
                )
            except Exception as exc:
                logger.warning("Failed to load ML model from %s: %s. Using heuristic fallback.", MODEL_PATH, exc)
        else:
            logger.warning("ML model artifact not found at %s. Using heuristic fallback.", MODEL_PATH)
    return _model_instance


def predict_node_criticality(
    nodes: list[Any],
    analysis: Any,
) -> list[dict[str, Any]]:
    """
    Run machine learning failure-risk inference across all architecture nodes.

    Extracts:
    1. in_degree
    2. out_degree
    3. betweenness centrality
    4. PageRank centrality
    5. Redundancy / replicas
    6. is_public (0.0 or 1.0)
    7. has_auth (0.0 or 1.0)
    8. Cascading blast radius percentage

    Returns per-node failure probability, classification, and top risk factors.
    """
    clf = get_classifier()
    model_version = get_model_version()

    # Build lookup dictionaries from analysis
    pagerank_map = getattr(analysis, "pagerank_scores", {}) or {}
    betweenness_map = getattr(analysis, "betweenness_scores", {}) or {}
    blast_radii = getattr(analysis, "blast_radii", {}) or {}
    bottleneck_ids = {b["node_id"] for b in getattr(analysis, "bottleneck_nodes", [])}
    spof_ids = {s["node_id"] for s in getattr(analysis, "spof_nodes", [])}

    if not betweenness_map:
        from app.ml.graph_intelligence import compute_betweenness_centrality
        node_ids = [getattr(n, "id", "") for n in nodes]
        edges = getattr(analysis, "edges", None)
        if edges:
            adj = {nid: [] for nid in node_ids}
            for e in edges:
                if e.source_id in adj:
                    adj[e.source_id].append(e.target_id)
            betweenness_map = compute_betweenness_centrality(node_ids, adj)
        elif hasattr(analysis, "adj"):
            betweenness_map = compute_betweenness_centrality(node_ids, getattr(analysis, "adj"))

    predictions = []

    for node in nodes:
        node_id = getattr(node, "id", "")
        title = getattr(node, "title", node_id)
        redundancy = float(getattr(node, "redundancy", 1))
        is_public = 1.0 if getattr(node, "is_public", False) else 0.0
        has_auth = 1.0 if getattr(node, "has_auth", True) else 0.0

        # Degree calculations
        in_degree = 0.0
        out_degree = 0.0
        edges = getattr(analysis, "edges", None)
        if edges:
            for e in edges:
                if e.target_id == node_id:
                    in_degree += 1.0
                if e.source_id == node_id:
                    out_degree += 1.0
        else:
            # Fallback estimation if edges not attached directly
            in_degree = 1.0
            out_degree = 1.0

        betweenness = float(betweenness_map.get(node_id, 0.0))
        pagerank = float(pagerank_map.get(node_id, 0.5))
        blast_pct = float(blast_radii.get(node_id, {}).get("impact_percentage", 0.0))

        features = [
            in_degree,
            out_degree,
            betweenness,
            pagerank,
            redundancy,
            is_public,
            has_auth,
            blast_pct,
        ]

        if clf is not None:
            try:
                X = np.array([features])
                proba = clf.predict_proba(X)[0]
                prob_critical = float(proba[1])
                is_critical = bool(prob_critical >= 0.5)
                confidence = float(max(proba))
            except Exception as exc:
                logger.warning("ML inference error for node %s: %s; using heuristic", node_id, exc)
                is_critical = bool(redundancy <= 1 and (node_id in spof_ids or blast_pct >= 50.0))
                prob_critical = 0.88 if is_critical else 0.12
                confidence = 0.88
        else:
            is_critical = bool(redundancy <= 1 and (node_id in spof_ids or blast_pct >= 50.0))
            prob_critical = 0.85 if is_critical else 0.15
            confidence = 0.85

        # Extract dominant risk factors
        risk_factors = []
        if redundancy <= 1:
            risk_factors.append("No active failover redundancy (single instance)")
        if blast_pct >= 50.0:
            risk_factors.append(f"High cascading failure blast radius ({blast_pct}%)")
        if is_public and not has_auth:
            risk_factors.append("Unauthenticated public ingress exposure")
        if node_id in spof_ids:
            risk_factors.append("Cut-vertex articulation point")
        if node_id in bottleneck_ids:
            risk_factors.append("Traffic bottleneck choke point")

        logger.info(
            "ML failure prediction: model_version=%s node_id=%s is_critical=%s failure_probability=%.4f confidence=%.4f",
            model_version,
            node_id,
            is_critical,
            prob_critical,
            confidence,
        )

        predictions.append({
            "node_id": node_id,
            "title": title,
            "is_failure_critical": is_critical,
            "failure_probability": round(prob_critical, 3),
            "confidence": round(confidence, 3),
            "model_version": model_version,
            "risk_factors": risk_factors,
            "features": {
                "in_degree": in_degree,
                "out_degree": out_degree,
                "betweenness": betweenness,
                "pagerank": round(pagerank, 4),
                "redundancy": int(redundancy),
                "blast_radius_pct": blast_pct,
            },
        })

    return predictions
