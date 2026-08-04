"""Tests for the markdown-to-scene compiler."""
import pytest
from app.services.markdown_import import parse_markdown_to_scene

VALID_YAML = """---
template: linear_pipeline
theme:
  primary: "#B08D57"
  background: "#0E2238"
stages:
  - title: Order Placed
    icon: cart
    description: Customer submits order via storefront.
  - title: Warehouse Picking
    icon: box
    description: Item located and retrieved from shelf.
---
"""

VALID_MARKDOWN = """
## Order Placed
Customer submits order via storefront.

## Warehouse Picking
Item located and retrieved from shelf.
"""


def test_valid_yaml_parses():
    res = parse_markdown_to_scene(VALID_YAML)
    assert res["errors"] == []
    assert res["config"]["template"] == "linear_pipeline"
    assert len(res["config"]["stages"]) == 2
    assert res["config"]["stages"][0]["title"] == "Order Placed"


def test_valid_markdown_headings_parse():
    res = parse_markdown_to_scene(VALID_MARKDOWN)
    assert res["errors"] == []
    assert res["config"]["template"] == "linear_pipeline"
    assert len(res["config"]["stages"]) == 2
    assert res["config"]["stages"][0]["title"] == "Order Placed"


def test_empty_markdown_returns_error():
    res = parse_markdown_to_scene("Just random text without headings")
    assert len(res["errors"]) > 0
    assert "No stages found" in res["errors"][0]
