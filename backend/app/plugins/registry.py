import logging
from typing import Dict, List, Optional
from app.plugins.plugin_interface import PluginManifest

logger = logging.getLogger(__name__)

DEFAULT_PLUGINS = [
    PluginManifest(
        name="Weather Telemetry Node",
        plugin_id="weather-node",
        version="1.1.0",
        description="Stream live environmental atmospheric sensors, temperature, and pressure onto 3D stages.",
        node_types=["weather_sensor", "atmospheric_station"],
        api_endpoints=["/api/v1/plugins/weather/data"],
        ui_components=["WeatherNodeWidget"],
        enabled=True,
        icon="cloud-sun",
        accent_color="#4CB8C4",
    ),
    PluginManifest(
        name="GitHub Commit Activity",
        plugin_id="github-metrics",
        version="1.0.4",
        description="Visualize real-time pull request velocity and commit pipelines in 3D topography.",
        node_types=["github_repository", "ci_cd_runner"],
        api_endpoints=["/api/v1/plugins/github/events"],
        ui_components=["GitHubCommitStream"],
        enabled=True,
        icon="git-branch",
        accent_color="#A67C3D",
    ),
    PluginManifest(
        name="Crypto Price Oracle",
        plugin_id="crypto-pricing",
        version="2.0.0",
        description="Connect decentralized oracle feeds for Bitcoin, Ethereum, and Solana tick rates.",
        node_types=["oracle_feed", "liquidity_pool"],
        api_endpoints=["/api/v1/plugins/crypto/ticks"],
        ui_components=["CryptoTickCard"],
        enabled=False,
        icon="coins",
        accent_color="#C99A52",
    ),
]


class PluginRegistry:
    """Manages active extensions and plugin manifestations in Schematic."""

    def __init__(self):
        self._plugins: Dict[str, PluginManifest] = {p.plugin_id: p for p in DEFAULT_PLUGINS}

    def list_plugins(self) -> List[PluginManifest]:
        return list(self._plugins.values())

    def get_plugin(self, plugin_id: str) -> Optional[PluginManifest]:
        return self._plugins.get(plugin_id)

    def register_plugin(self, manifest: PluginManifest) -> PluginManifest:
        self._plugins[manifest.plugin_id] = manifest
        logger.info(f"Registered plugin: {manifest.name} ({manifest.plugin_id})")
        return manifest

    def set_plugin_status(self, plugin_id: str, enabled: bool) -> Optional[PluginManifest]:
        plugin = self._plugins.get(plugin_id)
        if plugin:
            plugin.enabled = enabled
            logger.info(f"Plugin {plugin_id} enabled status set to: {enabled}")
            return plugin
        return None


plugin_registry = PluginRegistry()
