"""Schematic Machine Learning & Architecture Intelligence Package.

Combines trained Gradient-Boosted Decision Tree (GBDT via scikit-learn) failure prediction
with graph-theoretic topological algorithms (PageRank, Tarjan SCC, Articulation Points,
Brandes Betweenness) and multivariate anomaly detection for 3D living architecture schematics.
"""
from typing import Any
from app.ml.graph_intelligence import (
    ArchitectureNode,
    ArchitectureEdge,
    GraphAnalysisResult,
    TopologyGraphAnalyzer,
    compute_betweenness_centrality,
)
from app.ml.anomaly_detector import AnomalyDetector, TelemetryDataPoint, AnomalyReport
from app.ml.recommendation_engine import RecommendationEngine
from app.ml.classifier import (
    predict_node_criticality,
    get_model_metadata,
    get_model_version,
)


def analyze_architecture(
    stages: list[dict[str, Any]],
    connections: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """
    High-level analyzer that converts raw scene config stages/connections
    into a complete ML graph analysis with anomaly prediction and AI recommendations.
    """
    nodes = []
    for i, s in enumerate(stages):
        nid = s.get("id") or f"stage_{i}"
        title = s.get("title", f"Service {i + 1}")
        icon = s.get("icon", "server")

        # Determine node role and security context
        role = "service"
        is_public = False
        has_auth = True
        redundancy = s.get("redundancy", 1)

        lower_t = title.lower()
        if any(w in lower_t for w in ("gateway", "ingress", "client", "edge", "ui", "web", "cdn")):
            role = "ingress"
            is_public = True
            has_auth = not any(w in lower_t for w in ("public", "unauth", "open"))
        elif any(w in lower_t for w in ("db", "database", "postgres", "mysql", "mongo", "redis", "ledger", "store")):
            role = "database"
        elif any(w in lower_t for w in ("queue", "kafka", "rabbit", "pubsub", "sqs", "stream")):
            role = "queue"
        elif any(w in lower_t for w in ("cache", "memcached")):
            role = "cache"

        nodes.append(ArchitectureNode(
            id=nid,
            title=title,
            role=role,
            icon=icon,
            is_public=is_public,
            has_auth=has_auth,
            redundancy=redundancy,
            description=s.get("description", ""),
        ))

    edges = []
    if connections:
        for c in connections:
            edges.append(ArchitectureEdge(
                source_id=c.get("source_id", ""),
                target_id=c.get("target_id", ""),
                protocol=c.get("protocol", "https"),
                encrypted=c.get("encrypted", True),
                sync=c.get("sync", True),
            ))
    else:
        # Default sequential pipeline flow if no explicit edges provided
        for i in range(len(nodes) - 1):
            edges.append(ArchitectureEdge(
                source_id=nodes[i].id,
                target_id=nodes[i + 1].id,
                protocol="https",
                encrypted=True,
                sync=True,
            ))

    analyzer = TopologyGraphAnalyzer(nodes, edges)
    analysis = analyzer.analyze()
    recommendations = RecommendationEngine.generate_recommendations(analysis)
    ml_failure_predictions = predict_node_criticality(nodes, analysis)

    return {
        "reliability_score": analysis.reliability_score,
        "security_score": analysis.security_score,
        "scalability_score": analysis.scalability_score,
        "overall_health_score": round(
            (analysis.reliability_score + analysis.security_score + analysis.scalability_score) / 3.0, 1
        ),
        "pagerank_scores": analysis.pagerank_scores,
        "betweenness_scores": analysis.betweenness_scores,
        "spof_nodes": analysis.spof_nodes,
        "bottleneck_nodes": analysis.bottleneck_nodes,
        "circular_dependencies": analysis.circular_dependencies,
        "security_violations": analysis.security_violations,
        "blast_radii": analysis.blast_radii,
        "recommendations": recommendations,
        "ml_failure_predictions": ml_failure_predictions,
        "ml_model_version": get_model_version(),
        "node_count": len(nodes),
        "edge_count": len(edges),
    }


__all__ = [
    "ArchitectureNode",
    "ArchitectureEdge",
    "GraphAnalysisResult",
    "TopologyGraphAnalyzer",
    "compute_betweenness_centrality",
    "AnomalyDetector",
    "TelemetryDataPoint",
    "AnomalyReport",
    "RecommendationEngine",
    "predict_node_criticality",
    "get_model_metadata",
    "get_model_version",
    "analyze_architecture",
]
