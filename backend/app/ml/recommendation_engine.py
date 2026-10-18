"""AI-Driven Architecture Remediation Engine.

Synthesizes topological graph analysis, security audits, and anomaly metrics into
concrete, actionable architecture recommendations with automated fix proposals.
"""
from typing import Any
from app.ml.graph_intelligence import GraphAnalysisResult


class RecommendationEngine:
    @staticmethod
    def generate_recommendations(analysis: GraphAnalysisResult) -> list[dict[str, Any]]:
        recs: list[dict[str, Any]] = []
        rec_id = 1

        # 1. Remediate Single Points of Failure
        for spof in analysis.spof_nodes:
            recs.append({
                "id": f"rec_{rec_id}",
                "category": "reliability",
                "severity": spof["severity"],
                "title": f"Deploy Redundant Replica for '{spof['title']}'",
                "target_node_id": spof["node_id"],
                "description": (
                    f"'{spof['title']}' has no failover redundancy. A single crash will disconnect downstream services."
                ),
                "actionable_step": (
                    f"Configure multi-AZ active-passive or active-active clustering for '{spof['title']}' with an automated healthcheck failover."
                ),
                "auto_fix_patch": {
                    "type": "add_redundancy",
                    "node_id": spof["node_id"],
                    "replicas": 3,
                },
            })
            rec_id += 1

        # 2. Remediate Security Boundary Violations
        for sec in analysis.security_violations:
            recs.append({
                "id": f"rec_{rec_id}",
                "category": "security",
                "severity": sec["severity"],
                "title": f"Isolate Security Boundary on '{sec.get('title', sec.get('node_id', 'Target'))}'",
                "target_node_id": sec["node_id"],
                "description": sec["explanation"],
                "actionable_step": (
                    "Place an authenticated API gateway and mTLS termination layer before private data stores."
                ),
                "auto_fix_patch": {
                    "type": "insert_gateway",
                    "target_node_id": sec["node_id"],
                },
            })
            rec_id += 1

        # 3. Remediate Bottlenecks
        for bn in analysis.bottleneck_nodes:
            recs.append({
                "id": f"rec_{rec_id}",
                "category": "performance",
                "severity": bn["severity"],
                "title": f"Introduce Distributed Cache Before '{bn['title']}'",
                "target_node_id": bn["node_id"],
                "description": (
                    f"'{bn['title']}' experiences high fan-in ({bn['traffic_fan_in']}) and fan-out ({bn['traffic_fan_out']})."
                ),
                "actionable_step": (
                    f"Insert an in-memory Redis/Memcached cache layer or read-replica pool to offload repeat queries."
                ),
                "auto_fix_patch": {
                    "type": "insert_cache",
                    "target_node_id": bn["node_id"],
                },
            })
            rec_id += 1

        # 4. Circular Dependencies
        for cycle in analysis.circular_dependencies:
            cycle_str = " -> ".join(cycle + [cycle[0]])
            recs.append({
                "id": f"rec_{rec_id}",
                "category": "architecture",
                "severity": "critical",
                "title": "Decouple Circular Dependency Loop",
                "description": f"Detected circular service dependency: {cycle_str}.",
                "actionable_step": (
                    "Break the synchronous coupling by converting the return path into an asynchronous event message queue (e.g. Kafka or RabbitMQ)."
                ),
                "auto_fix_patch": {
                    "type": "decouple_async",
                    "cycle_nodes": cycle,
                },
            })
            rec_id += 1

        return recs
