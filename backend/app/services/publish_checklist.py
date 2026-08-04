from typing import Any
from app.services.health_score import compute_health_score


def evaluate_publish_checklist(scene: Any) -> dict[str, Any]:
    """
    Aggregates validation checks to ensure scene readiness before publication.
    Returns {"ready": bool, "score": int, "checks": [...]}
    """
    stages = getattr(scene, "stages", [])
    if not stages and isinstance(getattr(scene, "config_json", {}), dict):
        stages = scene.config_json.get("stages", [])

    health = compute_health_score(stages)
    score = health["score"]

    checks = []

    # Check 1: Stage Count
    stage_count_pass = len(stages) >= 2
    checks.append({
        "key": "stage_count",
        "label": "Minimum 2 stages defined",
        "passed": stage_count_pass,
        "message": f"Scene currently has {len(stages)} stage(s)." if not stage_count_pass else "At least 2 stages defined.",
    })

    # Check 2: All stages have non-empty titles & descriptions
    all_titles = True
    all_descs = True
    for s in stages:
        title = s.get("title", "") if isinstance(s, dict) else getattr(s, "title", "")
        desc = s.get("description", "") if isinstance(s, dict) else getattr(s, "description", "")
        if not title or not title.strip():
            all_titles = False
        if not desc or not desc.strip():
            all_descs = False

    checks.append({
        "key": "stage_titles",
        "label": "All stages have valid titles",
        "passed": all_titles,
        "message": "Every stage must have a descriptive title." if not all_titles else "All stage titles filled.",
    })

    checks.append({
        "key": "stage_descriptions",
        "label": "All stages have descriptions",
        "passed": all_descs,
        "message": "Some stages are missing descriptions." if not all_descs else "All descriptions present.",
    })

    # Check 3: Health Score threshold (>= 50)
    health_pass = score >= 50
    checks.append({
        "key": "health_score",
        "label": "Explainer Health Score >= 50",
        "passed": health_pass,
        "message": f"Health score is {score}/100." if not health_pass else f"Health score is {score}/100.",
    })

    # Check 4: Open Graph Image
    og_url = getattr(scene, "og_image_url", None)
    checks.append({
        "key": "og_image",
        "label": "Open Graph preview generated",
        "passed": bool(og_url),
        "message": "OG preview image generated." if og_url else "OG preview image not set (optional fallback will be used if skipped).",
    })

    # Overall readiness requires mandatory structural checks to pass
    mandatory_ready = stage_count_pass and all_titles and health_pass
    return {
        "ready": mandatory_ready,
        "score": score,
        "checks": checks,
    }
