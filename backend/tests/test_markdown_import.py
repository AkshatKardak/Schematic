"""Tests for the markdown-to-scene compiler."""
import pytest

from app.services.markdown_import import parse_markdown_scene, MarkdownParseError


VALID_YAML = """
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
  - title: Dispatch
    icon: truck
    description: Package handed off to courier.
"""


def test_valid_yaml_parses():
    config = parse_markdown_scene(VALID_YAML)
    assert config.template == "linear_pipeline"
    assert len(config.stages) == 3
    assert config.stages[0].title == "Order Placed"


def test_missing_template_reports_error():
    bad = VALID_YAML.replace("template: linear_pipeline\n", "")
    with pytest.raises(MarkdownParseError) as exc_info:
        parse_markdown_scene(bad)
    assert "template" in str(exc_info.value).lower()


def test_invalid_template_type():
    bad = VALID_YAML.replace("linear_pipeline", "random_graph")
    with pytest.raises(MarkdownParseError):
        parse_markdown_scene(bad)


def test_malformed_yaml_gives_line_error():
    bad_yaml = "template: linear_pipeline\nstages:\n  - title: OK\n    icon: [unclosed"
    with pytest.raises(MarkdownParseError) as exc_info:
        parse_markdown_scene(bad_yaml)
    assert "line" in str(exc_info.value).lower() or "parse" in str(exc_info.value).lower()


def test_stage_missing_title_raises():
    missing_title_yaml = """
template: linear_pipeline
stages:
  - icon: cart
    description: No title here.
"""
    with pytest.raises(MarkdownParseError) as exc_info:
        parse_markdown_scene(missing_title_yaml)
    assert "title" in str(exc_info.value).lower()


def test_empty_stages_list_raises():
    no_stages = """
template: linear_pipeline
stages: []
"""
    with pytest.raises(MarkdownParseError):
        parse_markdown_scene(no_stages)
