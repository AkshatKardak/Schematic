from typing import Any


def compute_health_score(stages: list[Any]) -> dict[str, Any]:
    """
    Computes an Explainer Health Score (0-100) and detailed findings for a scene's stages.
    Works with both Stage ORM instances and stage dict objects.
    """
    findings: list[dict[str, Any]] = []
    score = 100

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

    # Check 1: Stage Count
    if total_stages == 0:
        score -= 40
        findings.append({
            "type": "error",
            "category": "structure",
            "message": "Scene has no stages defined. Add at least 2 stages.",
        })
    elif total_stages < 2:
        score -= 20
        findings.append({
            "type": "warning",
            "category": "structure",
            "message": "Scene has only 1 stage. A workflow typically needs at least 2 stages to explain step-by-step progress.",
        })
    elif total_stages > 10:
        score -= 10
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

        # Duplicate title
        if title:
            lower_title = title.lower()
            if lower_title in titles_seen:
                duplicate_title_count += 1
            else:
                titles_seen.add(lower_title)

        # Description quality
        if not desc:
            empty_desc_count += 1
        elif len(desc) < 15:
            short_desc_count += 1
        desc_lengths.append(len(desc))

        # Icon check
        if not st["icon"]:
            missing_icon_count += 1

    if duplicate_title_count > 0:
        score -= min(20, duplicate_title_count * 10)
        findings.append({
            "type": "error",
            "category": "clarity",
            "message": f"{duplicate_title_count} stage(s) have duplicate titles. Give each stage a distinct, clear title.",
        })

    if empty_desc_count > 0:
        score -= min(30, empty_desc_count * 15)
        findings.append({
            "type": "warning",
            "category": "content",
            "message": f"{empty_desc_count} stage(s) are missing descriptions. Add descriptive text for your audience.",
        })
    elif short_desc_count > 0:
        score -= min(15, short_desc_count * 5)
        findings.append({
            "type": "info",
            "category": "content",
            "message": f"{short_desc_count} stage(s) have very brief descriptions (< 15 chars). Elaborate slightly for context.",
        })

    if missing_icon_count > 0 and total_stages > 0:
        score -= min(15, missing_icon_count * 5)
        findings.append({
            "type": "info",
            "category": "visuals",
            "message": f"{missing_icon_count} stage(s) are missing icons or custom visual symbols.",
        })

    # Check 3: Description Length Variance
    if len(desc_lengths) >= 3:
        avg_len = sum(desc_lengths) / len(desc_lengths)
        if avg_len > 0:
            variance = sum((l - avg_len) ** 2 for l in desc_lengths) / len(desc_lengths)
            std_dev = variance ** 0.5
            if std_dev > 100:
                score -= 10
                findings.append({
                    "type": "info",
                    "category": "readability",
                    "message": "Stage descriptions vary significantly in length. Consistent formatting improves pacing.",
                })

    final_score = max(0, min(100, score))
    return {
        "score": final_score,
        "findings": findings,
        "stage_count": total_stages,
    }
