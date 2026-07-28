import pytest
from app.services.markdown_import import parse_markdown_to_scene


MARKDOWN_STAGES = """
## Order Placed
Customer selects items and completes checkout.

## Payment Processed
Payment gateway verifies the transaction.

## Warehouse Dispatch
Order is picked, packed, and dispatched.

## Delivered
Package arrives at the customer's address.
"""

YAML_FRONTMATTER = """---
template: hub_spoke
stages:
  - title: Ingest
    icon: upload
    description: Data arrives at the hub.
  - title: Process
    icon: gear
    description: Transformations applied.
theme:
  primary: "#A67C3D"
  background: "#0E2238"
---
"""

YAML_CODEBLOCK = """
Some intro text.

```yaml
template: branching
stages:
  - title: Start
    icon: play
    description: Entry point.
theme:
  primary: "#4CB8C4"
  background: "#0E2238"
```
"""


def test_markdown_headings_parse():
    result = parse_markdown_to_scene(MARKDOWN_STAGES)
    assert result["errors"] == []
    config = result["config"]
    assert len(config["stages"]) == 4
    assert config["stages"][0]["title"] == "Order Placed"
    assert "Customer" in config["stages"][0]["description"]


def test_markdown_sets_linear_pipeline_default():
    result = parse_markdown_to_scene(MARKDOWN_STAGES)
    assert result["config"]["template"] == "linear_pipeline"


def test_yaml_frontmatter_parse():
    result = parse_markdown_to_scene(YAML_FRONTMATTER)
    assert result["errors"] == []
    config = result["config"]
    assert config["template"] == "hub_spoke"
    assert len(config["stages"]) == 2
    assert config["stages"][0]["title"] == "Ingest"


def test_yaml_codeblock_parse():
    result = parse_markdown_to_scene(YAML_CODEBLOCK)
    assert result["errors"] == []
    assert result["config"]["template"] == "branching"


def test_empty_content_returns_error():
    result = parse_markdown_to_scene("")
    assert len(result["errors"]) > 0


def test_no_stages_returns_error():
    result = parse_markdown_to_scene("Just some plain text with no headings or YAML.")
    assert len(result["errors"]) > 0
