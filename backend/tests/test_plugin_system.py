import pytest
from app.plugins.plugin_interface import PluginManifest
from app.plugins.registry import PluginRegistry


def test_plugin_registry_defaults():
    reg = PluginRegistry()
    plugins = reg.list_plugins()
    assert len(plugins) >= 3
    weather = reg.get_plugin("weather-node")
    assert weather is not None
    assert weather.enabled is True
    assert "weather_sensor" in weather.node_types


def test_plugin_enable_disable():
    reg = PluginRegistry()
    p = reg.set_plugin_status("github-metrics", False)
    assert p is not None
    assert p.enabled is False

    p2 = reg.set_plugin_status("github-metrics", True)
    assert p2 is not None
    assert p2.enabled is True


def test_plugin_registration():
    reg = PluginRegistry()
    manifest = PluginManifest(
        name="Custom AI Agent Runner",
        plugin_id="custom-agent-node",
        version="1.0.0",
        node_types=["agent_orchestrator"],
        enabled=True,
    )
    res = reg.register_plugin(manifest)
    assert res.plugin_id == "custom-agent-node"
    assert reg.get_plugin("custom-agent-node") is not None
