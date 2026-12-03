"""Schematic Graph Architecture Intelligence Package.

Performs deterministic graph-theoretic topological analysis (PageRank, Tarjan SCC,
Articulation Points, Dominator Tree, Min-Cut, Direct Removal Simulation, Brandes
Betweenness) and multivariate anomaly detection for 3D living architecture schematics.
"""
import re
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


def _has_token(text: str, tokens: tuple[str, ...]) -> bool:
    return any(re.search(rf"\b{re.escape(tok)}\b", text) for tok in tokens)


def _resolve_node_role(title: str, explicit_type: str | None) -> tuple[str, bool, bool]:
    lower_t = f"{title} {explicit_type or ''}".lower()
    if explicit_type in {"client", "gateway", "ingress", "cdn", "edge", "load_balancer"} or _has_token(
        lower_t, ("gateway", "ingress", "client", "edge", "ui", "web", "cdn")
    ):
        has_auth = not _has_token(lower_t, ("public", "unauth", "open"))
        return "ingress", True, has_auth
    if explicit_type in {"database", "storage"} or _has_token(
        lower_t, ("db", "database", "postgres", "postgresql", "mysql", "mongo", "mongodb", "ledger", "store")
    ):
        return "database", False, True
    if explicit_type in {"queue"} or _has_token(lower_t, ("queue", "kafka", "rabbit", "rabbitmq", "pubsub", "sqs", "stream")):
        return "queue", False, True
    if explicit_type in {"cache"} or _has_token(lower_t, ("cache", "memcached", "redis")):
        return "cache", False, True
    return "service", False, True


def analyze_architecture(
    stages: list[dict[str, Any]],
    connections: list[dict[str, Any]] | None = None,
    nodes: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """
    High-level analyzer that converts first-class graph nodes/edges (or legacy stage configs)
    into deterministic topological analysis, exact SPOF checks, and recommendations.
    """
    arch_nodes_map: dict[str, ArchitectureNode] = {}
    extracted_conns: list[dict[str, Any]] = list(connections or [])

    def _add_node(raw: dict[str, Any], idx: int) -> None:
        nid = str(raw.get("id") or f"stage_{idx}")
        if nid in arch_nodes_map:
            return
        title = str(raw.get("label") or raw.get("title") or f"Service {idx + 1}")
        explicit_type = raw.get("node_type") or raw.get("type")
        role, inferred_public, inferred_auth = _resolve_node_role(title, str(explicit_type) if explicit_type else None)
        arch_nodes_map[nid] = ArchitectureNode(
            id=nid,
            title=title,
            role=role,
            icon=str(raw.get("icon", "server")),
            is_public=bool(raw.get("is_public", inferred_public)),
            has_auth=bool(raw.get("has_auth", inferred_auth)),
            redundancy=max(1, int(raw.get("redundancy", 1))),
            description=str(raw.get("description", "")),
        )

    if nodes:
        for i, n in enumerate(nodes):
            _add_node(n, i)
    else:
        for i, s in enumerate(stages):
            nested_nodes = s.get("nodes") if isinstance(s, dict) else None
            if nested_nodes:
                for ni, n in enumerate(nested_nodes):
                    if isinstance(n, dict):
                        _add_node(n, i * 10 + ni)
            elif isinstance(s, dict):
                _add_node(s, i)
            if isinstance(s, dict):
                extracted_conns.extend(s.get("connections", []) or [])
                extracted_conns.extend(s.get("edges", []) or [])

    arch_nodes = list(arch_nodes_map.values())
    edges: list[ArchitectureEdge] = []
    if extracted_conns:
        seen_edges: set[tuple[str, str, str]] = set()
        for c in extracted_conns:
            src = str(c.get("source_id") or c.get("from_node_id") or c.get("from_node") or c.get("from") or "")
            dst = str(c.get("target_id") or c.get("to_node_id") or c.get("to_node") or c.get("to") or "")
            proto = str(c.get("protocol", "https")).lower()
            if src and dst and (src, dst, proto) not in seen_edges:
                seen_edges.add((src, dst, proto))
                edges.append(ArchitectureEdge(
                    source_id=src,
                    target_id=dst,
                    protocol=proto,
                    encrypted=bool(c.get("encrypted", proto not in {"http", "tcp"})),
                    sync=bool(c.get("sync", proto not in {"kafka", "amqp", "queue", "async", "event", "pubsub"})),
                ))
    else:
        for i in range(len(arch_nodes) - 1):
            edges.append(ArchitectureEdge(
                source_id=arch_nodes[i].id,
                target_id=arch_nodes[i + 1].id,
                protocol="https",
                encrypted=True,
                sync=True,
            ))

    analyzer = TopologyGraphAnalyzer(arch_nodes, edges)
    analysis = analyzer.analyze()
    recommendations = RecommendationEngine.generate_recommendations(analysis)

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
        "dominator_tree": analysis.dominator_tree,
        "min_cut": analysis.min_cut,
        "spof_analysis_method": "exact_graph_analysis",
        "bottleneck_nodes": analysis.bottleneck_nodes,
        "circular_dependencies": analysis.circular_dependencies,
        "security_violations": analysis.security_violations,
        "blast_radii": analysis.blast_radii,
        "recommendations": recommendations,
        "node_count": len(arch_nodes),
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
    "analyze_architecture",
]
