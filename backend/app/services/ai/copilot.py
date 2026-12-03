"""Conversational 3D Copilot Service.

Answers architecture questions using grounded LLM generation over deterministic
topological analysis facts, with graceful deterministic fallback.
"""
import logging
from typing import Any, Optional
from app.core.config import settings
from app.ml import analyze_architecture
from app.services.ai.providers import CompositeAIProvider

logger = logging.getLogger(__name__)


def extract_highlight_node_ids(query: str, analysis: dict[str, Any]) -> list[str]:
    """
    Extract relevant node IDs exclusively from deterministic analysis facts.
    Guarantees highlight node IDs come from the graph engine, never LLM hallucinations.
    """
    q = query.lower()
    nodes: list[str] = []

    if any(w in q for w in ("spof", "single point", "failure", "fail", "fragile")):
        nodes.extend(n["node_id"] for n in analysis.get("spof_nodes", []))
    elif any(w in q for w in ("bottleneck", "slow", "latency", "choke")):
        nodes.extend(n["node_id"] for n in analysis.get("bottleneck_nodes", []))
    elif any(w in q for w in ("security", "auth", "leak", "vulnerab", "hack", "protect")):
        nodes.extend(v["node_id"] for v in analysis.get("security_violations", []))
    elif any(w in q for w in ("cycle", "circular", "loop", "deadlock")):
        for cycle in analysis.get("circular_dependencies", []):
            nodes.extend(cycle)
    elif any(w in q for w in ("recommend", "improve", "optimize", "advice", "fix")):
        for n in analysis.get("spof_nodes", []):
            nodes.append(n["node_id"])
        for n in analysis.get("bottleneck_nodes", []):
            nodes.append(n["node_id"])
        for v in analysis.get("security_violations", []):
            nodes.append(v["node_id"])

    # If general question or nothing matched yet, highlight any detected critical issues
    if not nodes:
        for n in analysis.get("spof_nodes", []):
            nodes.append(n["node_id"])
        for n in analysis.get("bottleneck_nodes", []):
            nodes.append(n["node_id"])
        for v in analysis.get("security_violations", []):
            nodes.append(v["node_id"])

    # Preserve order and deduplicate
    return list(dict.fromkeys(nodes))


def generate_deterministic_answer(query: str, analysis: dict[str, Any]) -> str:
    """Deterministic keyword-based response generator used as provenance fallback."""
    q = query.lower().strip()
    answer_parts: list[str] = []

    if any(w in q for w in ("spof", "single point", "failure", "fail", "fragile")):
        if analysis.get("spof_nodes"):
            spof_details = "; ".join(
                f"**{n['title']}** ({n.get('reason') or n.get('explanation', 'single point of failure')})"
                for n in analysis["spof_nodes"]
            )
            answer_parts.append(
                f"🚨 **Single Point of Failure (SPOF) Identified:** {spof_details}"
            )
        else:
            answer_parts.append("✅ **No Single Points of Failure detected.** All critical nodes have redundancy or distributed fan-out.")

    elif any(w in q for w in ("bottleneck", "slow", "latency", "choke")):
        if analysis.get("bottleneck_nodes"):
            bn_names = ", ".join(f"**{n['title']}**" for n in analysis["bottleneck_nodes"])
            answer_parts.append(
                f"⚠️ **Throughput Bottlenecks Detected:** {bn_names}. "
                f"These nodes have disproportionate fan-in/fan-out ratios and should be protected with caching or read replicas."
            )
        else:
            answer_parts.append("✅ **No throughput bottlenecks detected.** Traffic distribution across nodes is balanced.")

    elif any(w in q for w in ("security", "auth", "leak", "vulnerab", "hack", "protect")):
        if analysis.get("security_violations"):
            sec_details = "; ".join(
                f"{v.get('title', v.get('node_id', 'Issue'))}: {v['explanation']}"
                for v in analysis["security_violations"]
            )
            answer_parts.append(
                f"🛡️ **Security Audit Findings ({len(analysis['security_violations'])} issues):** {sec_details}."
            )
        else:
            answer_parts.append("✅ **Security boundaries are intact.** All ingress conduits enforce authentication and databases are isolated.")

    elif any(w in q for w in ("recommend", "improve", "optimize", "advice", "fix")):
        if analysis.get("recommendations"):
            rec_titles = [
                f"• {r['title']} ({r['severity'].upper()}): {r['actionable_step']}"
                for r in analysis["recommendations"][:3]
            ]
            answer_parts.append("💡 **AI Architectural Recommendations:**\n" + "\n".join(rec_titles))
        else:
            answer_parts.append("✅ **Architecture is well-optimized.** Current reliability and security scores are high.")

    else:
        answer_parts.append(
            f"📊 **Architecture Status:** Overall Health Score: **{analysis['overall_health_score']}/100** "
            f"(Reliability: {analysis['reliability_score']}, Security: {analysis['security_score']}, Scalability: {analysis['scalability_score']}). "
            f"You have {analysis['node_count']} stages and {analysis['edge_count']} connections in this schematic."
        )

    return "\n\n".join(answer_parts)


def format_grounded_copilot_prompt(
    query: str,
    analysis: dict[str, Any],
    stages: list[dict[str, Any]],
) -> tuple[str, str]:
    """Format system instructions and user prompt strictly grounded in analysis facts."""
    system_instruction = (
        "You are an expert architecture copilot for Schematic. "
        "Answer the user's architectural question in 2 to 4 concise sentences using ONLY the supplied analysis facts. "
        "Cite relevant node titles in bold (e.g. **Node Name**). "
        "Do not invent facts, components, or metrics not present in the analysis."
    )

    stage_titles = [s.get("title") or s.get("id", "Unknown") for s in stages]
    spof_desc = ", ".join(f"{n['title']} (id: {n['node_id']})" for n in analysis.get("spof_nodes", [])) or "None"
    bn_desc = ", ".join(f"{n['title']} (id: {n['node_id']})" for n in analysis.get("bottleneck_nodes", [])) or "None"
    sec_desc = "; ".join(
        f"{v.get('title', v.get('node_id'))}: {v['explanation']}"
        for v in analysis.get("security_violations", [])
    ) or "None"
    cycles_desc = "; ".join(" -> ".join(c) for c in analysis.get("circular_dependencies", [])) or "None"
    recs_desc = "; ".join(
        f"{r['title']}: {r['actionable_step']}"
        for r in analysis.get("recommendations", [])[:3]
    ) or "None"

    user_prompt = f"""ANALYSIS FACTS:
- Overall Health Score: {analysis.get('overall_health_score')}/100 (Reliability: {analysis.get('reliability_score')}, Security: {analysis.get('security_score')}, Scalability: {analysis.get('scalability_score')})
- Components / Stages ({analysis.get('node_count')} total): {', '.join(stage_titles)}
- Total Connections: {analysis.get('edge_count')}
- Single Points of Failure (SPOFs): {spof_desc}
- Throughput Bottlenecks: {bn_desc}
- Security Violations: {sec_desc}
- Circular Dependencies: {cycles_desc}
- Top Recommendations: {recs_desc}

USER QUESTION:
{query}
"""
    return system_instruction, user_prompt


async def answer_copilot_query(
    query: str,
    stages: list[dict[str, Any]],
    connections: list[dict[str, Any]] | None = None,
    provider: Optional[Any] = None,
    nodes: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Grounded architecture query answering with deterministic fallback."""
    # 1. Always run analyze_architecture first to get structured facts
    analysis = analyze_architecture(stages, connections, nodes=nodes)

    # 2. Extract highlight node IDs strictly from the analysis facts
    highlight_node_ids = extract_highlight_node_ids(query, analysis)

    answer: str = ""
    used_fallback: bool = False

    ai_provider = provider or CompositeAIProvider()
    has_llm_key = bool(getattr(settings, "GEMINI_API_KEY", "") or getattr(settings, "GROQ_API_KEY", ""))

    if has_llm_key or provider is not None:
        try:
            sys_prompt, prompt_text = format_grounded_copilot_prompt(query, analysis, stages)
            if hasattr(ai_provider, "generate_text"):
                result = await ai_provider.generate_text(sys_prompt, prompt_text)
                if isinstance(result, tuple):
                    answer = result[0]
                    used_fallback = bool(result[2])
                else:
                    answer = str(result)
                    used_fallback = False
            else:
                raise AttributeError("Configured AI provider does not support generate_text")
        except Exception as exc:
            logger.warning("LLM copilot answer failed (%s), falling back to deterministic answer.", exc)
            answer = generate_deterministic_answer(query, analysis)
            used_fallback = True
    else:
        answer = generate_deterministic_answer(query, analysis)
        used_fallback = True

    return {
        "query": query,
        "answer": answer,
        "highlight_node_ids": highlight_node_ids,
        "used_fallback": used_fallback,
        "analysis_summary": {
            "reliability_score": analysis["reliability_score"],
            "security_score": analysis["security_score"],
            "scalability_score": analysis["scalability_score"],
            "spof_count": len(analysis["spof_nodes"]),
            "bottleneck_count": len(analysis["bottleneck_nodes"]),
            "security_violations_count": len(analysis["security_violations"]),
        },
    }
