"""Tests for scene config validation."""
import pytest
from app.services.scene_config import validate_scene_config

VALID_CONFIG = {
    "template": "linear_pipeline",
    "stages": [
        {"title": "Order Placed", "icon": "cart", "description": "Customer submits order"},
        {"title": "Dispatch", "icon": "truck", "description": "Package shipped"},
    ],
    "theme": {"primary": "#B08D57", "background": "#0E2238"},
}


def test_valid_config_passes():
    err = validate_scene_config(VALID_CONFIG)
    assert err is None


def test_invalid_template_type_returns_error():
    bad = {**VALID_CONFIG, "template": "flying_saucer"}
    err = validate_scene_config(bad)
    assert err is not None
    assert "template" in err


def test_stage_missing_title_returns_error():
    bad_stages = [{"icon": "cart", "description": "no title"}]
    bad = {**VALID_CONFIG, "stages": bad_stages}
    err = validate_scene_config(bad)
    assert err is not None
    assert "title is required" in err


def test_all_four_templates_accepted():
    for tmpl in ["linear_pipeline", "hub_spoke", "warehouse_grid", "branching"]:
        cfg = {**VALID_CONFIG, "template": tmpl}
        err = validate_scene_config(cfg)
        assert err is None
