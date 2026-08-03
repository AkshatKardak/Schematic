"""Tests for scene config validation (the most logic-heavy service)."""
import pytest
from pydantic import ValidationError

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
    result = validate_scene_config(VALID_CONFIG)
    assert result.template == "linear_pipeline"
    assert len(result.stages) == 2


def test_missing_template_raises():
    bad = {**VALID_CONFIG}
    del bad["template"]
    with pytest.raises(ValidationError) as exc_info:
        validate_scene_config(bad)
    errors = exc_info.value.errors()
    fields = [e["loc"][0] for e in errors]
    assert "template" in fields


def test_invalid_template_type_raises():
    bad = {**VALID_CONFIG, "template": "flying_saucer"}
    with pytest.raises(ValidationError):
        validate_scene_config(bad)


def test_empty_stages_raises():
    bad = {**VALID_CONFIG, "stages": []}
    with pytest.raises(ValidationError) as exc_info:
        validate_scene_config(bad)
    errors = exc_info.value.errors()
    assert any(e["loc"][0] == "stages" for e in errors)


def test_stage_missing_title_raises():
    bad_stages = [{"icon": "cart", "description": "no title"}]
    bad = {**VALID_CONFIG, "stages": bad_stages}
    with pytest.raises(ValidationError):
        validate_scene_config(bad)


def test_theme_invalid_hex_raises():
    bad = {**VALID_CONFIG, "theme": {"primary": "not-a-hex", "background": "#0E2238"}}
    with pytest.raises(ValidationError):
        validate_scene_config(bad)


def test_all_four_templates_accepted():
    for tmpl in ["linear_pipeline", "hub_spoke", "warehouse_grid", "branching"]:
        cfg = {**VALID_CONFIG, "template": tmpl}
        result = validate_scene_config(cfg)
        assert result.template == tmpl
