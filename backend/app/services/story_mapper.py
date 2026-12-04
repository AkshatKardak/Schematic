"""Maps validated StorySpec objects onto the single Schematic graph schema (nodes, edges, stages)."""
from __future__ import annotations

import math
from typing import Any

from app.schemas.ai_generation import (
    AiIntermediateRepresentation,
    AiSceneIntermediate,
    AiStageIntermediate,
    StageConnectionSchema,
    StageNodeSchema,
)
from app.schemas.story import StorySpec

ACTION_COLORS: dict[str, str] = {
    "arrives": "#4CB8C4",
    "pays": "#A67C3D",
    "checks": "#6495ED",
    "stores": "#6E8B5C",
    "notifies": "#D49B4B",
    "delivers": "#3FB5A8",
    "approves": "#7BC47F",
    "fails": "#D96B52",
    "recovers": "#5CC6B8",
}


def compute_actor_positions(story: StorySpec) -> dict[str, list[float]]:
    """Compute clean deterministic 3D coordinates driven by narrative_shape."""
    count = max(1, len(story.actors))
    shape = story.narrative_shape
    positions: dict[str, list[float]] = {}

    if shape == "hub":
        # Actor 0 / central hub near origin; spokes arranged cleanly around it
        for idx, actor in enumerate(story.actors):
            if idx == 2 or (count > 2 and idx == 0 and actor.kind in {"brain", "shop", "team"}):
                # Prefer core hub actor near center
                pass
        hub_idx = next(
            (i for i, a in enumerate(story.actors) if a.kind in {"brain", "shop", "team", "website"}),
            min(2, count - 1),
        )
        ring_actors = [a for i, a in enumerate(story.actors) if i != hub_idx]
        positions[story.actors[hub_idx].id] = [0.0, 0.8, 0.0]
        radius = 5.4
        for r_i, actor in enumerate(ring_actors):
            angle = (r_i / max(1, len(ring_actors))) * math.pi * 2.0 - math.pi / 2.0
            x = round(math.cos(angle) * radius, 2)
            z = round(math.sin(angle) * radius, 2)
            y = round(0.45 * math.sin(r_i * 1.1), 2)
            positions[actor.id] = [x, y, z]
    elif shape == "city_blocks":
        cols = 4 if count >= 8 else 3
        spacing_x = 4.0
        spacing_z = 4.2
        rows = math.ceil(count / cols)
        for idx, actor in enumerate(story.actors):
            col = idx % cols
            row = idx // cols
            x = round((col - (cols - 1) / 2.0) * spacing_x, 2)
            z = round((row - (rows - 1) / 2.0) * spacing_z, 2)
            y = round(0.35 if (row + col) % 2 == 0 else 0.0, 2)
            positions[actor.id] = [x, y, z]
    else:
        # "journey" — flowing forward promenade with gentle vertical rhythm
        step_x = 3.2
        half = (count - 1) / 2.0
        for idx, actor in enumerate(story.actors):
            x = round((idx - half) * step_x, 2)
            z = round(math.sin(idx * 0.72) * 3.0, 2)
            y = round(math.cos(idx * 0.55) * 0.65, 2)
            positions[actor.id] = [x, y, z]

    return positions


def _dominant_actor_actions(story: StorySpec) -> dict[str, str]:
    mapping: dict[str, str] = {}
    for ch in story.chapters:
        for aid in ch.actors:
            mapping.setdefault(aid, ch.action)
    for actor in story.actors:
        mapping.setdefault(actor.id, "arrives")
    return mapping


def story_to_graph_bundle(story: StorySpec) -> dict[str, Any]:
    """
    Convert a StorySpec into the unified graph schema:
      - actor  -> nodes row  (label=plainName, node_type=kind, meta.role, meta.action, meta.kind)
      - link   -> edges row  (label=whatMoves)
      - chapter -> stages row (description=caption, focus_node_ids, focus_edge_ids, camera_keyframe)
    """
    positions = compute_actor_positions(story)
    actor_actions = _dominant_actor_actions(story)
    nodes_by_id: dict[str, dict[str, Any]] = {}
    nodes: list[dict[str, Any]] = []

    for idx, actor in enumerate(story.actors):
        action = actor_actions.get(actor.id, "arrives")
        node_dict = {
            "id": actor.id,
            "label": actor.plainName,
            "node_type": actor.kind,
            "type": actor.kind,
            "position": positions.get(actor.id, [idx * 2.5, 0.0, 0.0]),
            "redundancy": 1,
            "is_public": actor.kind in {"person", "phone", "website"},
            "has_auth": True,
            "description": actor.role,
            "meta": {
                "role": actor.role,
                "action": action,
                "kind": actor.kind,
                "narrative_shape": story.narrative_shape,
                "description": actor.role,
            },
        }
        nodes_by_id[actor.id] = node_dict
        nodes.append(node_dict)

    edges: list[dict[str, Any]] = []
    used_edge_ids: set[str] = set()
    for link in story.links:
        base_id = f"{link.from_id}->{link.to}"
        edge_id = base_id if base_id not in used_edge_ids else f"{base_id}:{len(edges)}"
        used_edge_ids.add(edge_id)
        edges.append(
            {
                "id": edge_id,
                "from_node": link.from_id,
                "to_node": link.to,
                "protocol": "Flow",
                "latency_ms": 20,
                "label": link.whatMoves,
            }
        )

    stages: list[dict[str, Any]] = []
    for idx, chapter in enumerate(story.chapters):
        focus_set = set(chapter.actors)
        touched_edges = [
            e for e in edges if e["from_node"] in focus_set and e["to_node"] in focus_set
        ]
        if not touched_edges:
            touched_edges = [
                e for e in edges if e["from_node"] in focus_set or e["to_node"] in focus_set
            ]

        pts = [positions[aid] for aid in chapter.actors if aid in positions]
        if pts:
            cx = sum(p[0] for p in pts) / len(pts)
            cy = sum(p[1] for p in pts) / len(pts)
            cz = sum(p[2] for p in pts) / len(pts)
        else:
            cx, cy, cz = 0.0, 0.0, 0.0

        orbit_angle = (idx / max(1, len(story.chapters))) * math.pi * 0.8 - 0.35
        cam_dist = 8.5 + (idx % 2) * 1.4
        cam_pos = [
            round(cx + math.sin(orbit_angle) * cam_dist, 2),
            round(cy + 4.4 + (idx % 3) * 0.4, 2),
            round(cz + math.cos(orbit_angle) * cam_dist, 2),
        ]
        cam_target = [round(cx, 2), round(cy, 2), round(cz, 2)]

        focus_nodes_payload = [
            {
                **nodes_by_id[aid],
                "meta": {
                    **nodes_by_id[aid]["meta"],
                    "action": chapter.action,
                },
            }
            for aid in chapter.actors
            if aid in nodes_by_id
        ]

        stages.append(
            {
                "id": f"chapter_{idx + 1}",
                "title": chapter.title,
                "description": chapter.caption,
                "action": chapter.action,
                "order": idx + 1,
                "color": ACTION_COLORS.get(chapter.action, "#4CB8C4"),
                "focus_node_ids": list(chapter.actors),
                "focus_edge_ids": [e["id"] for e in touched_edges],
                "camera_keyframe": {
                    "position": cam_pos,
                    "target": cam_target,
                    "action": chapter.action,
                    "narrative_shape": story.narrative_shape,
                    "caption": chapter.caption,
                },
                "nodes": focus_nodes_payload,
                "connections": touched_edges,
            }
        )

    return {
        "title": story.title,
        "narrative_shape": story.narrative_shape,
        "story": story.model_dump(by_alias=True),
        "nodes": nodes,
        "edges": edges,
        "stages": stages,
        "config_json": {
            "template": "hub_spoke" if story.narrative_shape == "hub" else "linear_pipeline",
            "narrative_shape": story.narrative_shape,
            "story": story.model_dump(by_alias=True),
            "nodes": nodes,
            "edges": edges,
            "stages": stages,
            "theme": {"primary": "#A67C3D", "background": "#0E2238"},
        },
    }


def story_to_scene_config(story: StorySpec) -> dict[str, Any]:
    """Convert a StorySpec directly into a GeneratedSceneConfig-compatible dict with additive story metadata."""
    bundle = story_to_graph_bundle(story)
    return {
        "title": story.title,
        "description": story.chapters[0].caption if story.chapters else story.title,
        "narrative_shape": story.narrative_shape,
        "story": bundle["story"],
        "nodes": [
            {
                "id": n["id"],
                "label": n["label"],
                "type": n["node_type"],
                "position": n["position"],
                "color": ACTION_COLORS.get(n["meta"]["action"], "#4CB8C4"),
                "meta": n["meta"],
            }
            for n in bundle["nodes"]
        ],
        "edges": [
            {
                "from_node": e["from_node"],
                "to_node": e["to_node"],
                "label": e["label"],
                "animated": True,
            }
            for e in bundle["edges"]
        ],
        "stages": [
            {
                "id": s["id"],
                "title": s["title"],
                "description": s["description"],
                "order": s["order"],
                "action": s["action"],
                "focus_node_ids": s["focus_node_ids"],
                "focus_edge_ids": s["focus_edge_ids"],
                "camera_keyframe": s["camera_keyframe"],
            }
            for s in bundle["stages"]
        ],
    }


def story_to_ir(
    story: StorySpec,
    provider_used: str = "local",
    fallback_reason: str | None = None,
    used_fallback: bool = False,
) -> AiIntermediateRepresentation:
    """Convert a validated StorySpec into AiIntermediateRepresentation for job pipeline callers."""
    bundle = story_to_graph_bundle(story)
    ai_stages: list[AiStageIntermediate] = []
    for stg in bundle["stages"]:
        ai_stages.append(
            AiStageIntermediate(
                title=stg["title"],
                type=stg["action"],
                description=stg["description"],
                nodes=[
                    StageNodeSchema(
                        id=n["id"],
                        label=n["label"],
                        type=n["node_type"],
                        description=n["description"],
                    )
                    for n in stg["nodes"]
                ],
                connections=[
                    StageConnectionSchema(
                        from_node=c["from_node"],
                        to_node=c["to_node"],
                        protocol=c["protocol"],
                        label=c["label"],
                    )
                    for c in stg["connections"]
                ],
                source_references=[],
            )
        )

    return AiIntermediateRepresentation(
        title=story.title,
        description=story.chapters[0].caption if story.chapters else story.title,
        scenes=[AiSceneIntermediate(title=story.title, stages=ai_stages)],
        assumptions=[
            "Written in plain everyday language with dedicated characters and actions per chapter."
        ],
        warnings=[],
        confidence_score=0.94 if not used_fallback else 0.88,
        used_fallback=used_fallback,
        fallback_reason=fallback_reason,
        provider_used=provider_used,
    )
