"""Tests for deterministic architecture assembly registry and word-boundary routing."""
import random
import pytest
from httpx import AsyncClient

from app.services.ai.providers import TemplateProvider
from app.services.architecture.registry import (
    AUDIENCE_OPTIONS,
    BUILDING_OPTIONS,
    CAPABILITY_OPTIONS,
    assemble,
    suggest_chips_from_prompt,
)


def test_word_boundary_prevents_email_ai_and_metadata_etl_false_positives():
    """Substring bugs like 'email' -> 'ai' and 'metadata' -> 'data' must never trigger."""
    provider = TemplateProvider()

    ir_email = provider._generate_template_schematic("Send weekly transactional email alerts to users", "architecture_overview", "modern_dark")
    assert "RAG" not in ir_email.title
    assert "Vector" not in ir_email.title

    ir_meta = provider._generate_template_schematic("Store user metadata headers and account settings", "architecture_overview", "modern_dark")
    assert "Lakehouse" not in ir_meta.title
    assert "Snowflake" not in ir_meta.title


def test_suggest_chips_word_boundaries_and_limited_ai_note(monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "GROQ_API_KEY", "")

    suggestion = suggest_chips_from_prompt("Send email alerts with metadata document upload")
    assert "notifications" in suggestion["capabilities"]
    assert "file_uploads" in suggestion["capabilities"]
    assert "ai_features" not in suggestion["capabilities"]
    assert suggestion["ai_limited"] is True
    assert "limited" in suggestion["note"].lower()


def test_registry_100_combinations_deterministic_and_valid():
    rng = random.Random(42)
    buildings = list(BUILDING_OPTIONS.keys())
    audiences = list(AUDIENCE_OPTIONS.keys())
    caps = list(CAPABILITY_OPTIONS.keys())

    # Enumerate 100 distinct or seeded combos including empty/skipped inputs
    combos = [{}] + [
        {
            "building": rng.choice(buildings),
            "audience": rng.choice(audiences),
            "capabilities": rng.sample(caps, k=rng.randint(0, min(4, len(caps)))),
        }
        for _ in range(99)
    ]

    for combo in combos:
        out_a = assemble(combo)
        out_b = assemble(combo)
        assert out_a == out_b
        node_ids = {n["id"] for n in out_a["nodes"]}
        assert len(node_ids) >= 3
        assert len(out_a["edges"]) >= 2
        for edge in out_a["edges"]:
            assert edge["from_node"] in node_ids
            assert edge["to_node"] in node_ids
        assert len(out_a["stages"]) >= 2
        for stage in out_a["stages"]:
            for nid in stage["focus_node_ids"]:
                assert nid in node_ids


@pytest.mark.asyncio
async def test_assemble_endpoint_works_without_llm_keys(client: AsyncClient, monkeypatch):
    from app.core.config import settings

    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "GROQ_API_KEY", "")

    reg = await client.post(
        "/api/v1/auth/register",
        json={"email": "assemble_user@example.com", "password": "password123", "name": "Builder"},
    )
    assert reg.status_code in (200, 201)
    headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

    # Skipped fields -> still assembles valid graph cleanly without AI keys
    res = await client.post(
        "/api/scenes/assemble",
        headers=headers,
        json={"capabilities": ["payments", "notifications"]},
    )
    assert res.status_code == 201
    payload = res.json()
    scene = payload["scene"]
    assert len(scene["nodes"]) >= 6
    assert len(scene["edges"]) >= 5
    assert len(scene["stages"]) == 3
    assert len(payload["defaults_applied"]) >= 3
    assert all(len(s.get("focus_node_ids") or []) > 0 for s in scene["stages"])
    assert any(len(s.get("focus_edge_ids") or []) > 0 for s in scene["stages"])
    assert all(len(s.get("focus_edge_ids") or []) > 0 for s in scene["stages"])
    persisted_edge_ids = {e["id"] for e in scene["edges"]}
    covered_persisted = {eid for s in scene["stages"] for eid in s.get("focus_edge_ids", [])}
    assert covered_persisted == persisted_edge_ids

    # Verify SPOF & Publish work seamlessly on assembled scene (<60s flow)
    spofs = await client.get(f"/api/scenes/{scene['id']}/spofs", headers=headers)
    assert spofs.status_code == 200
    assert spofs.json()["method"] == "exact_graph_analysis"

    # Quick suggest-chips check
    chips = await client.post(
        "/api/scenes/suggest-chips",
        headers=headers,
        json={"prompt": "Online store with Stripe checkout and email receipts"},
    )
    assert chips.status_code == 200
    c_data = chips.json()
    assert c_data["building"] == "online_store"
    assert "payments" in c_data["capabilities"]
    assert "notifications" in c_data["capabilities"]
    assert "ai_features" not in c_data["capabilities"]


def test_assemble_edges_and_stage_connections_match_node_ids():
    """Every edge produced by assemble() must reference valid node IDs and feed stages."""
    assembled = assemble({"building": "saas_tool", "audience": "internal_team", "capabilities": ["user_accounts", "payments"]})
    node_ids = {n["id"] for n in assembled["nodes"]}
    assert assembled["edges"]

    edge_ids = set()
    for edge in assembled["edges"]:
        assert edge["id"]
        assert edge["from_node"] in node_ids
        assert edge["to_node"] in node_ids
        edge_ids.add(edge["id"])

    assert all(len(stage.get("focus_edge_ids", [])) > 0 for stage in assembled["stages"])
    covered_edge_ids = {eid for stage in assembled["stages"] for eid in stage.get("focus_edge_ids", [])}
    assert covered_edge_ids == edge_ids
    banned_jargon = ("cors", "grpc", "ast", "p99", "dlq", "cqrs", "tls", "betweenness", "gbdt")
    for stage in assembled["stages"]:
        assert len(stage["title"]) <= 24
        text = f"{stage['title']} {stage['description']}".lower()
        for word in banned_jargon:
            assert word not in text
        for conn in stage.get("connections", []):
            assert conn["from_node"] in node_ids
            assert conn["to_node"] in node_ids
    for node in assembled["nodes"]:
        assert len(node["label"]) <= 24


def test_all_8_story_recipes_yield_8_to_14_actors_and_5_to_7_chapters():
    """Accept A3: all 8 recipes produce 8-14 distinct actors, 5-7 chapters, all referenced."""
    from app.services.architecture.story_recipes import (
        _recipe_food_delivery,
        _recipe_online_store,
        _recipe_clinic_booking,
        _recipe_school_courses,
        _recipe_ride_booking,
        _recipe_event_tickets,
        _recipe_approvals,
        _recipe_contextual,
    )

    recipes = [
        _recipe_food_delivery(),
        _recipe_online_store(),
        _recipe_clinic_booking(),
        _recipe_school_courses(),
        _recipe_ride_booking(),
        _recipe_event_tickets(),
        _recipe_approvals(),
        _recipe_contextual("Build a custom pet sitting marketplace"),
    ]
    assert len(recipes) == 8
    for recipe in recipes:
        actor_ids = [a["id"] for a in recipe["actors"]]
        assert len(actor_ids) == len(set(actor_ids))
        assert 8 <= len(actor_ids) <= 14
        assert 5 <= len(recipe["chapters"]) <= 7
        referenced = {aid for ch in recipe["chapters"] for aid in ch["actors"]}
        assert set(actor_ids).issubset(referenced)
