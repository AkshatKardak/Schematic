import re
from typing import Any

try:
    import yaml
except ImportError:
    yaml = None  # type: ignore


STAGE_HEADING_RE = re.compile(r"^#{2,3}\s+(.+)", re.MULTILINE)
YAML_BLOCK_RE = re.compile(r"```ya?ml\n([\s\S]*?)```", re.MULTILINE)
FRONTMATTER_RE = re.compile(r"^---\n([\s\S]*?)\n---", re.MULTILINE)


def parse_markdown_to_scene(content: str) -> dict[str, Any]:
    """
    Parses markdown/YAML into a scene config_json dict.
    Supports two modes:
      1. YAML front-matter block with full scene config.
      2. Markdown headings as stages (## Stage Title) with optional description paragraphs.
    Returns {"config": {...}, "errors": [...]}
    """
    errors: list[str] = []

    # Mode 1: front-matter YAML
    fm_match = FRONTMATTER_RE.match(content.strip())
    if fm_match and yaml is not None:
        try:
            config = yaml.safe_load(fm_match.group(1))
            if not isinstance(config, dict):
                errors.append("line 1: front-matter must be a YAML object")
                return {"config": {}, "errors": errors}
            return {"config": config, "errors": []}
        except yaml.YAMLError as exc:
            errors.append(f"YAML parse error: {exc}")
            return {"config": {}, "errors": errors}

    # Mode 2: YAML code block
    yaml_match = YAML_BLOCK_RE.search(content)
    if yaml_match and yaml is not None:
        try:
            config = yaml.safe_load(yaml_match.group(1))
            if not isinstance(config, dict):
                errors.append("YAML block must be an object")
                return {"config": {}, "errors": errors}
            return {"config": config, "errors": []}
        except yaml.YAMLError as exc:
            errors.append(f"YAML block parse error: {exc}")
            return {"config": {}, "errors": errors}

    # Mode 3: Markdown headings -> stages
    lines = content.split("\n")
    stages = []
    current_title: str | None = None
    current_desc_lines: list[str] = []

    for lineno, line in enumerate(lines, start=1):
        heading_match = re.match(r"^#{2,3}\s+(.+)", line)
        if heading_match:
            if current_title is not None:
                stages.append({
                    "title": current_title,
                    "description": " ".join(current_desc_lines).strip(),
                    "icon": "circle",
                })
            current_title = heading_match.group(1).strip()
            current_desc_lines = []
        elif current_title is not None and line.strip() and not line.startswith("#"):
            current_desc_lines.append(line.strip())

    if current_title is not None:
        stages.append({
            "title": current_title,
            "description": " ".join(current_desc_lines).strip(),
            "icon": "circle",
        })

    if not stages:
        errors.append("No stages found. Use ## headings for each stage, or provide a YAML front-matter block.")
        return {"config": {}, "errors": errors}

    config = {
        "template": "linear_pipeline",
        "stages": stages,
        "theme": {"primary": "#A67C3D", "background": "#0E2238"},
    }
    return {"config": config, "errors": []}


def generate_draft_from_docs(content: str) -> list[dict[str, str]]:
    """
    Pattern-based heuristic parser for documentation.
    Headings (## or ###) become candidate stage titles.
    The first paragraph under each heading becomes the candidate stage description.
    Returns a list of suggested stage objects without auto-committing to DB.
    """
    lines = content.split("\n")
    suggestions: list[dict[str, str]] = []
    current_title: str | None = None
    current_desc: list[str] = []

    for line in lines:
        line_str = line.strip()
        heading_match = re.match(r"^#{1,3}\s+(.+)", line_str)
        if heading_match:
            if current_title:
                suggestions.append({
                    "title": current_title,
                    "description": " ".join(current_desc).strip(),
                })
            current_title = heading_match.group(1).strip()
            current_desc = []
        elif current_title and line_str and not line_str.startswith("#"):
            # capture description lines until empty line or next heading
            if len(current_desc) < 4:  # limit description to first paragraph snippet
                current_desc.append(line_str)

    if current_title:
        suggestions.append({
            "title": current_title,
            "description": " ".join(current_desc).strip(),
        })

    return suggestions

