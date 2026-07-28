import pytest
from app.services.scene_config import validate_scene_config


def test_valid_empty_config():
    assert validate_scene_config({}) is None


def test_valid_full_config():
    config = {
        "template": "linear_pipeline",
        "stages": [{"title": "Order Placed", "icon": "cart", "description": "Customer places order"}],
        "theme": {"primary": "#A67C3D", "background": "#0E2238"},
    }
    assert validate_scene_config(config) is None


def test_invalid_template():
    err = validate_scene_config({"template": "freeform_graph"})
    assert err is not None
    assert "template" in err


def test_all_valid_templates():
    for t in ("linear_pipeline", "hub_spoke", "warehouse_grid", "branching"):
        assert validate_scene_config({"template": t}) is None


def test_stage_missing_title():
    err = validate_scene_config({"stages": [{"icon": "cart"}]})
    assert err is not None
    assert "title" in err


def test_stage_empty_title():
    err = validate_scene_config({"stages": [{"title": "   "}]})
    assert err is not None
    assert "title" in err


def test_stages_not_a_list():
    err = validate_scene_config({"stages": "not-a-list"})
    assert err is not None


def test_theme_invalid_type():
    err = validate_scene_config({"theme": "not-a-dict"})
    assert err is not None
    assert "theme" in err


def test_config_not_a_dict():
    err = validate_scene_config("not a dict")  # type: ignore
    assert err is not None
