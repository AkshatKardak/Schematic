import pytest
from app.services.ai_scene_generation import (
    generate_fallback_scene_config,
    GeneratedSceneConfig,
    GenerateSceneRequest,
)


def test_generate_fallback_scene_config_iot():
    config = generate_fallback_scene_config("Show an IoT sensor telemetry mesh to cloud")
    assert isinstance(config, GeneratedSceneConfig)
    assert len(config.nodes) >= 3
    assert len(config.edges) >= 2
    assert len(config.stages) >= 3
    assert any("sensor" in n.id.lower() or "sensor" in n.label.lower() for n in config.nodes)


def test_generate_fallback_scene_config_auth():
    config = generate_fallback_scene_config("Create zero-trust auth token verification gateway")
    assert isinstance(config, GeneratedSceneConfig)
    assert len(config.nodes) >= 3
    assert len(config.stages) >= 3
    assert any("auth" in n.id.lower() or "auth" in n.label.lower() for n in config.nodes)


def test_request_validation():
    req = GenerateSceneRequest(prompt="Valid prompt string with sufficient length")
    assert req.prompt.startswith("Valid")

    with pytest.raises(Exception):
        GenerateSceneRequest(prompt="a")  # Too short
