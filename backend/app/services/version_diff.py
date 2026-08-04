from typing import Any


def compute_version_diff(old_config: dict[str, Any], new_config: dict[str, Any]) -> dict[str, Any]:
    """
    Computes a structured diff between two scene config snapshots.
    Identifies added stages, removed stages, and modified attributes.
    """
    old_stages = old_config.get("stages", []) if isinstance(old_config, dict) else []
    new_stages = new_config.get("stages", []) if isinstance(new_config, dict) else []

    old_by_title = {s.get("title", f"Stage {i}"): s for i, s in enumerate(old_stages)}
    new_by_title = {s.get("title", f"Stage {i}"): s for i, s in enumerate(new_stages)}

    added_titles = list(new_by_title.keys() - old_by_title.keys())
    removed_titles = list(old_by_title.keys() - new_by_title.keys())

    modified_stages = []

    for title in set(old_by_title.keys()) & set(new_by_title.keys()):
        old_s = old_by_title[title]
        new_s = new_by_title[title]
        changes = []

        for field in ("description", "icon", "color", "narration_asset_id", "presenter_notes"):
            v_old = old_s.get(field)
            v_new = new_s.get(field)
            if v_old != v_new:
                changes.append(f"{field}: '{v_old}' -> '{v_new}'")

        if changes:
            modified_stages.append({
                "title": title,
                "changes": changes,
            })

    return {
        "added_stages": added_titles,
        "removed_stages": removed_titles,
        "modified_stages": modified_stages,
        "template_changed": old_config.get("template") != new_config.get("template"),
    }
