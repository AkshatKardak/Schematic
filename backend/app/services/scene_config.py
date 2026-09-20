from typing import Any

VALID_TEMPLATES = {
    "linear_pipeline",
    "hub_spoke",
    "warehouse_grid",
    "branching",
    "event_driven_mesh",
    "cqrs_event_sourcing",
    "microservices_dag",
    "serverless_edge",
}


def validate_scene_config(config: dict[str, Any]) -> str | None:
    """
    Validates scene config_json against the product spec schema.
    Returns None if valid, or an error string describing the first failing field.
    """
    if not isinstance(config, dict):
        return "config_json must be a JSON object"

    template = config.get("template")
    if template is not None and template not in VALID_TEMPLATES:
        return f"config_json.template must be one of {sorted(VALID_TEMPLATES)}, got '{template}'"

    stages = config.get("stages")
    if stages is not None:
        if not isinstance(stages, list):
            return "config_json.stages must be a list"
        for i, stage in enumerate(stages):
            if not isinstance(stage, dict):
                return f"config_json.stages[{i}] must be an object"
            if "title" not in stage:
                return f"config_json.stages[{i}].title is required"
            if not isinstance(stage["title"], str) or not stage["title"].strip():
                return f"config_json.stages[{i}].title must be a non-empty string"

    theme = config.get("theme")
    if theme is not None:
        if not isinstance(theme, dict):
            return "config_json.theme must be an object"
        for key in ("primary", "background"):
            val = theme.get(key)
            if val is not None and not isinstance(val, str):
                return f"config_json.theme.{key} must be a string"

    return None
