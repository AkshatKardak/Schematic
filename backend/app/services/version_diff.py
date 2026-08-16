from typing import Any, Dict, List
from datetime import datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.models.scene import Scene
from app.models.stage import Stage
from app.models.scene_version import SceneVersion


def compute_version_diff(old_config: dict[str, Any], new_config: dict[str, Any]) -> dict[str, Any]:
    """
    Computes a comprehensive structured diff between two scene config snapshots.
    Identifies added stages, removed stages, modified stage properties, node changes,
    connection changes, and theme setting modifications.
    """
    old_stages = old_config.get("stages", []) if isinstance(old_config, dict) else []
    new_stages = new_config.get("stages", []) if isinstance(new_config, dict) else []

    old_by_title = {s.get("title", f"Stage {i}"): (i, s) for i, s in enumerate(old_stages)}
    new_by_title = {s.get("title", f"Stage {i}"): (i, s) for i, s in enumerate(new_stages)}

    added_titles = list(new_by_title.keys() - old_by_title.keys())
    removed_titles = list(old_by_title.keys() - new_by_title.keys())

    modified_stages = []

    for title in set(old_by_title.keys()) & set(new_by_title.keys()):
        old_idx, old_s = old_by_title[title]
        new_idx, new_s = new_by_title[title]
        changes = []

        if old_idx != new_idx:
            changes.append(f"order_index: {old_idx} -> {new_idx}")

        for field in ("description", "icon", "color", "narration_asset_id", "presenter_notes"):
            v_old = old_s.get(field)
            v_new = new_s.get(field)
            if v_old != v_new:
                changes.append(f"{field}: '{v_old}' -> '{v_new}'")

        # Compare nodes
        old_nodes = old_s.get("nodes", [])
        new_nodes = new_s.get("nodes", [])
        if len(old_nodes) != len(new_nodes):
            changes.append(f"nodes_count: {len(old_nodes)} -> {len(new_nodes)}")

        # Compare connections
        old_conns = old_s.get("connections", [])
        new_conns = new_s.get("connections", [])
        if len(old_conns) != len(new_conns):
            changes.append(f"connections_count: {len(old_conns)} -> {len(new_conns)}")

        if changes:
            modified_stages.append({
                "index": new_idx,
                "title": title,
                "changes": changes,
            })

    old_theme = old_config.get("theme", {}) if isinstance(old_config, dict) else {}
    new_theme = new_config.get("theme", {}) if isinstance(new_config, dict) else {}
    theme_changed = old_theme != new_theme

    return {
        "added_stages": added_titles,
        "removed_stages": removed_titles,
        "modified_stages": modified_stages,
        "template_changed": old_config.get("template") != new_config.get("template"),
        "theme_changed": theme_changed,
    }


async def restore_version_as_new_draft(
    db: AsyncSession,
    scene: Scene,
    version: SceneVersion,
    user_email: str,
) -> tuple[Scene, SceneVersion]:
    """
    Restores an old scene version immutable snapshot by writing its snapshot into the scene draft state
    and creating a NEW version snapshot record without altering/overwriting history.
    """
    restored_config = dict(version.config_json_snapshot)
    scene.config_json = restored_config
    scene.status = "draft"
    scene.updated_at = datetime.now(timezone.utc)

    # Re-sync Stage DB models with the restored snapshot stages
    res_stages = await db.execute(select(Stage).where(Stage.scene_id == scene.id))
    for stg in res_stages.scalars().all():
        await db.delete(stg)
    await db.flush()

    stages_config = restored_config.get("stages", [])
    for idx, s_cfg in enumerate(stages_config):
        stg = Stage(
            scene_id=scene.id,
            order_index=idx,
            title=s_cfg.get("title", f"Stage {idx+1}"),
            description=s_cfg.get("description", ""),
            color=s_cfg.get("color", "#A67C3D"),
            presenter_notes=s_cfg.get("presenter_notes", ""),
        )
        db.add(stg)

    await db.flush()

    # Get max version_number for this scene
    vnum_res = await db.execute(
        select(func.coalesce(func.max(SceneVersion.version_number), 0)).where(SceneVersion.scene_id == scene.id)
    )
    next_vnum = (vnum_res.scalar() or 0) + 1

    new_version = SceneVersion(
        scene_id=scene.id,
        version_number=next_vnum,
        config_json_snapshot=restored_config,
        change_summary=f"Restored from version {version.version_number}",
        created_by=user_email,
        created_at=datetime.now(timezone.utc),
    )
    db.add(new_version)
    await db.flush()

    return scene, new_version
