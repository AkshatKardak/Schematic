import logging
from typing import List
from fastapi import APIRouter, HTTPException, status
from app.plugins.plugin_interface import PluginManifest
from app.plugins.registry import plugin_registry

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/plugins", response_model=List[PluginManifest])
async def list_plugins():
    """List all registered plugins, node capabilities, and endpoint manifests."""
    return plugin_registry.list_plugins()


@router.post("/plugins/{plugin_id}/enable", response_model=PluginManifest)
async def enable_plugin(plugin_id: str):
    """Enable an installed plugin."""
    plugin = plugin_registry.set_plugin_status(plugin_id, True)
    if not plugin:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plugin not found")
    return plugin


@router.post("/plugins/{plugin_id}/disable", response_model=PluginManifest)
async def disable_plugin(plugin_id: str):
    """Disable an installed plugin."""
    plugin = plugin_registry.set_plugin_status(plugin_id, False)
    if not plugin:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Plugin not found")
    return plugin


@router.post("/plugins", response_model=PluginManifest, status_code=status.HTTP_201_CREATED)
async def install_plugin(manifest: PluginManifest):
    """Install and register a custom plugin manifest."""
    return plugin_registry.register_plugin(manifest)
