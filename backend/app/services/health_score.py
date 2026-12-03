"""
Explainer Scene Health Score Calculator

Auditable Evaluation Rubric:
| Category    | Check                  | Condition                                     | Penalty     | Max Deduction |
|-------------|------------------------|-----------------------------------------------|-------------|---------------|
| Structure   | Empty Scene            | Total stages == 0                             | -40 pts     | -40 pts       |
| Structure   | Single Stage           | Total stages == 1                             | -20 pts     | -20 pts       |
| Structure   | Overloaded Scene       | Total stages > 10                             | -10 pts     | -10 pts       |
| Clarity     | Duplicate Stage Titles | Duplicate title found (case-insensitive)      | -10 pts/ea  | -20 pts       |
| Content     | Missing Description    | Stage description is empty                    | -15 pts/ea  | -30 pts       |
| Content     | Brief Description      | Stage description < 15 characters             | -5 pts/ea   | -15 pts       |
| Visuals     | Missing Visual Icon    | Stage has no icon or visual media asset       | -5 pts/ea   | -15 pts       |
| Readability | Pacing Length Variance | Std dev of description lengths > 100 (>=3 stg)| -10 pts     | -10 pts       |
"""

from typing import Any, List, Dict, Optional

from app.ml.graph_intelligence import ArchitectureEdge, ArchitectureNode, TopologyGraphAnalyzer

# Base starting score for an explainer scene
BASE_HEALTH_SCORE: int = 100

# Structural completeness penalties & thresholds
PENALTY_NO_STAGES: int = 40          # Scene has no stages defined (major structural incompleteness)
PENALTY_SINGLE_STAGE: int = 20       # Scene has only 1 stage (lacks progression)
PENALTY_TOO_MANY_STAGES: int = 10    # Scene has > 10 stages (cognitive overload risk)
THRESHOLD_MAX_STAGES: int = 10       # Maximum recommended stages per scene before penalty

# Title clarity penalties & caps
PENALTY_DUPLICATE_TITLE: int = 10    # Penalty per duplicate title
MAX_PENALTY_DUPLICATE_TITLES: int = 20  # Cap on duplicate title penalties

# Content descriptive quality penalties & caps
PENALTY_EMPTY_DESC: int = 15         # Penalty per stage missing description
MAX_PENALTY_EMPTY_DESC: int = 30     # Cap on empty description penalties
PENALTY_SHORT_DESC: int = 5          # Penalty per stage with brief description
MAX_PENALTY_SHORT_DESC: int = 15     # Cap on brief description penalties
THRESHOLD_MIN_DESC_LEN: int = 15     # Minimum chars for a complete description

# Visual clarity penalties & caps
PENALTY_MISSING_ICON: int = 5        # Penalty per stage missing an icon/visual asset
MAX_PENALTY_MISSING_ICONS: int = 15  # Cap on missing icon penalties

# Pacing & length variance penalties
PENALTY_HIGH_VARIANCE: int = 10      # Penalty if descriptions vary dramatically in length
THRESHOLD_VARIANCE_STD_DEV: float = 100.0  # Standard deviation threshold
MIN_STAGES_FOR_VARIANCE: int = 3     # Minimum stages required to evaluate variance


def _score_level(score: int) -> str:
    if score >= 80:
        return "good"
    if score >= 60:
        return "warning"
    return "critical"


def _normalize_role(raw_type: Any) -> str:
    val = str(raw_type or "service").strip().lower()
    if val in {"gateway", "ingress", "cdn", "load_balancer", "waf"}:
        return "ingress"
    if val in {"database", "db", "storage", "sql", "nosql"}:
        return "database"
    if val in {"queue", "broker", "event_bus", "kafka"}:
        return "queue"
    if val in {"cache", "redis"}:
        return "cache"
    if val in {"external", "third_party"}:
        return "third_party"
    if val == "client":
        return "client"
    return "service"


def _compute_graph_health_score(
    stages: List[Any],
    nodes: List[Dict[str, Any]],
    edges: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """Evaluate a scene graph using deterministic graph primitives without GBDT/ML."""
    findings: List[Dict[str, Any]] = []
    score = BASE_HEALTH_SCORE

    arch_nodes: List[ArchitectureNode] = []
    seen_node_ids: set[str] = set()
    for idx, raw in enumerate(nodes):
        if isinstance(raw, dict):
            nid = str(raw.get("id") or f"node_{idx}").strip()
            if not nid or nid in seen_node_ids:
                continue
            seen_node_ids.add(nid)
            label = str(raw.get("title") or raw.get("label") or nid)
            role = _normalize_role(raw.get("node_type") or raw.get("type") or raw.get("role"))
            redundancy = int(raw.get("redundancy", 1) or 1)
            is_public = bool(raw.get("is_public", False))
            has_auth = bool(raw.get("has_auth", True))
        else:
            nid = str(getattr(raw, "id", f"node_{idx}")).strip()
            if not nid or nid in seen_node_ids:
                continue
            seen_node_ids.add(nid)
            label = str(getattr(raw, "label", None) or getattr(raw, "title", nid) or nid)
            role = _normalize_role(getattr(raw, "node_type", None) or getattr(raw, "role", "service"))
            redundancy = int(getattr(raw, "redundancy", 1) or 1)
            is_public = bool(getattr(raw, "is_public", False))
            has_auth = bool(getattr(raw, "has_auth", True))
        arch_nodes.append(
            ArchitectureNode(
                id=nid,
                title=label,
                role=role,
                is_public=is_public,
                has_auth=has_auth,
                redundancy=redundancy,
            )
        )

    arch_edges: List[ArchitectureEdge] = []
    seen_edges: set[tuple[str, str, str]] = set()
    for raw_edge in edges or []:
        if isinstance(raw_edge, dict):
            src = str(
                raw_edge.get("from_node_id")
                or raw_edge.get("from_node")
                or raw_edge.get("from")
                or raw_edge.get("source_id")
                or ""
            ).strip()
            dst = str(
                raw_edge.get("to_node_id")
                or raw_edge.get("to_node")
                or raw_edge.get("to")
                or raw_edge.get("target_id")
                or ""
            ).strip()
            proto = str(raw_edge.get("protocol") or "https").lower()
        else:
            src = str(getattr(raw_edge, "from_node_id", "")).strip()
            dst = str(getattr(raw_edge, "to_node_id", "")).strip()
            proto = str(getattr(raw_edge, "protocol", "https") or "https").lower()
        if src in seen_node_ids and dst in seen_node_ids and (src, dst, proto) not in seen_edges:
            seen_edges.add((src, dst, proto))
            arch_edges.append(ArchitectureEdge(source_id=src, target_id=dst, protocol=proto))

    analyzer = TopologyGraphAnalyzer(arch_nodes, arch_edges)

    # 1. Exact SPOFs (Tarjan articulation points, dominators, single-copy sinks)
    spofs = [
        sp
        for sp in analyzer.detect_spofs()
        if analyzer.nodes.get(sp["node_id"]) and analyzer.nodes[sp["node_id"]].role not in {"client", "third_party"}
    ]
    spof_ids = {sp["node_id"] for sp in spofs}
    if spofs:
        score -= min(48, len(spofs) * 12)
        for sp in spofs:
            findings.append({
                "type": "error" if sp.get("disconnected_count", 0) > 0 else "warning",
                "category": "reliability",
                "message": sp["explanation"],
            })

    # 2. Missing auth on public-facing nodes
    unauth_public = [
        n for n in arch_nodes if n.is_public and not n.has_auth and n.role != "third_party"
    ]
    if unauth_public:
        score -= min(30, len(unauth_public) * 15)
        for node in unauth_public:
            findings.append({
                "type": "error",
                "category": "security",
                "message": f"{node.title} is publicly reachable without authentication.",
            })

    # 3. Single-copy infrastructure not already listed as SPOF
    single_copy_nodes = [
        n
        for n in arch_nodes
        if n.redundancy <= 1 and n.role not in {"client", "third_party"} and n.id not in spof_ids
    ]
    if single_copy_nodes:
        score -= min(15, len(single_copy_nodes) * 5)
        for node in single_copy_nodes:
            findings.append({
                "type": "info",
                "category": "redundancy",
                "message": f"{node.title} runs as a single copy without failover redundancy.",
            })

    # 4. Disconnected graph components / orphan nodes
    visited: set[str] = set()
    components: List[List[ArchitectureNode]] = []
    for node in arch_nodes:
        if node.id in visited:
            continue
        comp: List[ArchitectureNode] = []
        queue = [node.id]
        visited.add(node.id)
        while queue:
            curr = queue.pop(0)
            comp.append(analyzer.nodes[curr])
            for nxt in analyzer.undirected_adj.get(curr, []):
                if nxt not in visited:
                    visited.add(nxt)
                    queue.append(nxt)
        components.append(comp)

    if len(components) > 1 and len(arch_nodes) > 1:
        components.sort(key=len, reverse=True)
        disconnected_titles = [n.title for comp in components[1:] for n in comp]
        score -= min(20, len(disconnected_titles) * 10)
        findings.append({
            "type": "warning",
            "category": "topology",
            "message": f"Disconnected component detected: {', '.join(disconnected_titles)} not connected to main flow.",
        })

    final_score = max(0, min(100, score))
    return {
        "score": final_score,
        "level": _score_level(final_score),
        "findings": findings,
        "checks": [
            {
                "id": f"check-{idx}",
                "name": f.get("category", "graph").title(),
                "passed": False,
                "message": f["message"],
            }
            for idx, f in enumerate(findings)
        ],
        "stage_count": len(stages),
        "node_count": len(arch_nodes),
        "edge_count": len(arch_edges),
        "method": "deterministic_graph_checks",
    }


def compute_health_score(
    stages: List[Any],
    nodes: Optional[List[Dict[str, Any]]] = None,
    edges: Optional[List[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    """
    Computes an Explainer Health Score (0-100) and detailed findings for a scene.
    Uses deterministic graph checks when graph nodes are provided; falls back to
    the legacy stage rubric when only stage objects exist.
    """
    if nodes:
        return _compute_graph_health_score(stages, nodes, edges)

    findings: List[Dict[str, Any]] = []
    score = BASE_HEALTH_SCORE

    stage_list = []
    for s in stages:
        if isinstance(s, dict):
            stage_list.append({
                "id": s.get("id"),
                "title": s.get("title", ""),
                "description": s.get("description", ""),
                "icon": s.get("icon") or s.get("icon_asset_id"),
                "media": s.get("media") or s.get("media_asset_id"),
                "color": s.get("color", ""),
            })
        else:
            stage_list.append({
                "id": getattr(s, "id", None),
                "title": getattr(s, "title", ""),
                "description": getattr(s, "description", ""),
                "icon": getattr(s, "icon_asset_id", None),
                "media": getattr(s, "media_asset_id", None),
                "color": getattr(s, "color", ""),
            })

    total_stages = len(stage_list)

    # Check 1: Stage Count Structure
    if total_stages == 0:
        score -= PENALTY_NO_STAGES
        findings.append({
            "type": "error",
            "category": "structure",
            "message": "Scene has no stages defined. Add at least 2 stages.",
        })
    elif total_stages < 2:
        score -= PENALTY_SINGLE_STAGE
        findings.append({
            "type": "warning",
            "category": "structure",
            "message": "Scene has only 1 stage. A workflow typically needs at least 2 stages to explain step-by-step progress.",
        })
    elif total_stages > THRESHOLD_MAX_STAGES:
        score -= PENALTY_TOO_MANY_STAGES
        findings.append({
            "type": "info",
            "category": "structure",
            "message": f"Scene has {total_stages} stages. Consider splitting into multiple scenes for better engagement.",
        })

    # Check 2: Stage Details Audit
    titles_seen = set()
    empty_desc_count = 0
    short_desc_count = 0
    missing_icon_count = 0
    duplicate_title_count = 0
    desc_lengths = []

    for idx, st in enumerate(stage_list, start=1):
        title = st["title"].strip()
        desc = st["description"].strip()

        # Duplicate title check
        if title:
            lower_title = title.lower()
            if lower_title in titles_seen:
                duplicate_title_count += 1
            else:
                titles_seen.add(lower_title)

        # Description quality check
        if not desc:
            empty_desc_count += 1
        elif len(desc) < THRESHOLD_MIN_DESC_LEN:
            short_desc_count += 1
        desc_lengths.append(len(desc))

        # Visual icon check
        if not st["icon"] and not st["media"]:
            missing_icon_count += 1

    if duplicate_title_count > 0:
        deduction = min(MAX_PENALTY_DUPLICATE_TITLES, duplicate_title_count * PENALTY_DUPLICATE_TITLE)
        score -= deduction
        findings.append({
            "type": "error",
            "category": "clarity",
            "message": f"{duplicate_title_count} stage(s) have duplicate titles. Give each stage a distinct, clear title.",
        })

    if empty_desc_count > 0:
        deduction = min(MAX_PENALTY_EMPTY_DESC, empty_desc_count * PENALTY_EMPTY_DESC)
        score -= deduction
        findings.append({
            "type": "warning",
            "category": "content",
            "message": f"{empty_desc_count} stage(s) are missing descriptions. Add descriptive text for your audience.",
        })
    elif short_desc_count > 0:
        deduction = min(MAX_PENALTY_SHORT_DESC, short_desc_count * PENALTY_SHORT_DESC)
        score -= deduction
        findings.append({
            "type": "info",
            "category": "content",
            "message": f"{short_desc_count} stage(s) have very brief descriptions (< {THRESHOLD_MIN_DESC_LEN} chars). Elaborate slightly for context.",
        })

    if missing_icon_count > 0 and total_stages > 0:
        deduction = min(MAX_PENALTY_MISSING_ICONS, missing_icon_count * PENALTY_MISSING_ICON)
        score -= deduction
        findings.append({
            "type": "info",
            "category": "visuals",
            "message": f"{missing_icon_count} stage(s) are missing icons or custom visual symbols.",
        })

    # Check 3: Description Length Variance
    if len(desc_lengths) >= MIN_STAGES_FOR_VARIANCE:
        avg_len = sum(desc_lengths) / len(desc_lengths)
        if avg_len > 0:
            variance = sum((l - avg_len) ** 2 for l in desc_lengths) / len(desc_lengths)
            std_dev = variance ** 0.5
            if std_dev > THRESHOLD_VARIANCE_STD_DEV:
                score -= PENALTY_HIGH_VARIANCE
                findings.append({
                    "type": "info",
                    "category": "readability",
                    "message": "Stage descriptions vary significantly in length. Consistent formatting improves pacing.",
                })

    final_score = max(0, min(100, score))
    return {
        "score": final_score,
        "level": _score_level(final_score),
        "findings": findings,
        "stage_count": total_stages,
    }
