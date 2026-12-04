"""Phase 1 tests: Story schema, validator, 5-step provider chain, 8 no-key prompts, and single graph schema."""
from __future__ import annotations

import asyncio
import json
import time

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.config import settings
import app.db.session as db_session
from app.models.project import Project
from app.models.scene import Scene
from app.models.stage import Stage
from app.models.user import User
from app.schemas.story import BANNED_STORY_JARGON, STORY_SYSTEM_PROMPT, validate_story
from app.services.ai.story_chain import StoryChainOrchestrator, _ProviderCallError
from app.services.architecture.registry import assemble
from app.services.architecture.story_recipes import build_local_story
from app.services.graph_service import sync_scene_graph
from app.services.story_mapper import story_to_graph_bundle


def _valid_story_payload(title: str = "Neighborhood Bakery Orders") -> dict:
    return {
        "title": title,
        "narrative_shape": "journey",
        "actors": [
            {"id": "a1", "plainName": "Morning Customer", "kind": "person", "role": "Orders pastries before work."},
            {"id": "a2", "plainName": "Bakery Phone App", "kind": "phone", "role": "Shows warm tray counts and pickup times."},
            {"id": "a3", "plainName": "Order Helper", "kind": "brain", "role": "Checks oven capacity and pickup slot."},
            {"id": "a4", "plainName": "Pastry Counter", "kind": "shop", "role": "Packs boxes with name stickers."},
            {"id": "a5", "plainName": "Card Checkout", "kind": "payment", "role": "Collects tap-to-pay cleanly."},
            {"id": "a6", "plainName": "Recipe Book", "kind": "vault", "role": "Saves orders and favorite treats."},
            {"id": "a7", "plainName": "Pickup Timer", "kind": "clock", "role": "Counts ten minutes to fresh batch."},
            {"id": "a8", "plainName": "Text Updates", "kind": "message", "role": "Tells customer box is ready at counter."},
        ],
        "links": [
            {"from": "a1", "to": "a2", "whatMoves": "Pastry selection"},
            {"from": "a2", "to": "a3", "whatMoves": "Pickup request"},
            {"from": "a3", "to": "a5", "whatMoves": "Card charge"},
            {"from": "a5", "to": "a6", "whatMoves": "Paid receipt"},
            {"from": "a3", "to": "a4", "whatMoves": "Kitchen ticket"},
            {"from": "a4", "to": "a7", "whatMoves": "Batch countdown"},
            {"from": "a4", "to": "a8", "whatMoves": "Ready ping"},
            {"from": "a8", "to": "a1", "whatMoves": "Counter pickup text"},
        ],
        "chapters": [
            {"title": "Picking Treats", "caption": "Customer taps warm croissants in the app.", "action": "arrives", "actors": ["a1", "a2"]},
            {"title": "Checking Ovens", "caption": "The order helper confirms the morning tray is free.", "action": "checks", "actors": ["a2", "a3", "a7"]},
            {"title": "Quick Tap Pay", "caption": "Card payment clears and saves a receipt.", "action": "pays", "actors": ["a3", "a5", "a6"]},
            {"title": "Packing the Box", "caption": "Bakers box the order at the front shop counter.", "action": "stores", "actors": ["a4", "a6"]},
            {"title": "Ready Bell", "caption": "A quick text invites the customer inside.", "action": "notifies", "actors": ["a8", "a1"]},
        ],
    }


def test_story_system_prompt_is_under_1500_tokens():
    # Conservative token estimate (~1.35x word count) well under 1500 tokens
    words = len(STORY_SYSTEM_PROMPT.split())
    assert words < 600
    assert words * 1.5 < 1500


def test_validate_story_catches_counts_dangling_links_and_all_banned_jargon():
    base = _valid_story_payload()
    spec, errs = validate_story(base)
    assert spec is not None and errs == []

    too_few_actors = {**base, "actors": base["actors"][:4]}
    spec_bad, errs_bad = validate_story(too_few_actors)
    assert spec_bad is None and any("actors" in e for e in errs_bad)

    too_few_chapters = {**base, "chapters": base["chapters"][:3]}
    spec_bad2, errs_bad2 = validate_story(too_few_chapters)
    assert spec_bad2 is None and any("chapters" in e for e in errs_bad2)

    dangling_link = {
        **base,
        "links": [*base["links"], {"from": "a1", "to": "missing_actor", "whatMoves": "Ghost packet"}],
    }
    spec_bad3, errs_bad3 = validate_story(dangling_link)
    assert spec_bad3 is None and any("unknown actor id" in e for e in errs_bad3)

    bad_chapter_actor = {
        **base,
        "chapters": [
            *base["chapters"][:-1],
            {**base["chapters"][-1], "actors": ["ghost_actor"]},
        ],
    }
    spec_bad4, errs_bad4 = validate_story(bad_chapter_actor)
    assert spec_bad4 is None and any("unknown actor id" in e for e in errs_bad4)

    for term in BANNED_STORY_JARGON:
        jargon_story = _valid_story_payload(title=f"App using {term.upper()} inside")
        s_jargon, errs_j = validate_story(jargon_story)
        assert s_jargon is None, f"Expected banned term '{term}' to fail validation"
        assert any("banned technical jargon" in e for e in errs_j)


def test_8_different_prompts_no_key_produce_distinct_rich_stories():
    prompts = [
        "Food delivery from neighborhood restaurants to hungry diners",
        "Online clothing store with cart and home shipping",
        "Family clinic appointment booking and checkup visits",
        "Online school course with videos homework and grading",
        "City ride hailing app matching nearby drivers",
        "Concert ticket sales with waiting room and seat holds",
        "Team purchase approval workflow with finance payout",
        "Neighborhood tool library lending club for tools",
    ]

    titles: list[str] = []
    for prompt in prompts:
        spec = build_local_story(prompt)
        validated, errs = validate_story(spec)
        assert validated is not None and errs == []
        assert 5 <= len(spec.chapters) <= 7
        assert 8 <= len(spec.actors) <= 14
        titles.append(spec.title)

    assert len(set(titles)) == 8
    # Verify default food delivery JSON structure cleanly
    sample_json = build_local_story(prompts[0]).model_dump(by_alias=True)
    assert sample_json["narrative_shape"] == "journey"
    assert sample_json["links"][0]["from"] in {a["id"] for a in sample_json["actors"]}


@pytest.mark.asyncio
async def test_5_step_chain_walks_all_mocked_providers_and_falls_through_fast(monkeypatch):
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "GROQ_API_KEY", "")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "")

    async def fail_rate_limit(sys_p: str, usr_p: str, timeout_s: float) -> str:
        raise _ProviderCallError("rate_limited", "429")

    async def fail_server(sys_p: str, usr_p: str, timeout_s: float) -> str:
        raise _ProviderCallError("server_error", "503")

    async def fail_timeout(sys_p: str, usr_p: str, timeout_s: float) -> str:
        raise _ProviderCallError("timeout", "timeout")

    def ok_caller(title: str):
        async def _ok(sys_p: str, usr_p: str, timeout_s: float) -> str:
            return json.dumps(_valid_story_payload(title=title))
        return _ok

    # Step 1: gemini succeeds -> no fallback notice
    res1 = await StoryChainOrchestrator(
        callers={"gemini": ok_caller("Story From Gemini")}
    ).generate_story("coffee delivery")
    assert res1.provider_used == "gemini"
    assert res1.used_fallback is False
    assert res1.notice is None

    # Step 2: gemini 429 -> immediate fallthrough to gemini-lite
    t0 = time.monotonic()
    res2 = await StoryChainOrchestrator(
        callers={"gemini": fail_rate_limit, "gemini-lite": ok_caller("Story From Lite")}
    ).generate_story("coffee delivery")
    assert time.monotonic() - t0 < 1.0
    assert res2.provider_used == "gemini-lite"
    assert res2.fallback_reason == "rate_limited"
    assert res2.used_fallback is True
    assert res2.notice == "Made with the backup helper"

    # Step 3: gemini & gemini-lite fail -> groq succeeds
    res3 = await StoryChainOrchestrator(
        callers={
            "gemini": fail_rate_limit,
            "gemini-lite": fail_server,
            "groq": ok_caller("Story From Groq"),
        }
    ).generate_story("coffee delivery")
    assert res3.provider_used == "groq"
    assert res3.used_fallback is True
    assert res3.notice == "Made with the backup helper"

    # Step 4: first 3 fail -> openrouter succeeds
    res4 = await StoryChainOrchestrator(
        callers={
            "gemini": fail_rate_limit,
            "gemini-lite": fail_server,
            "groq": fail_timeout,
            "openrouter": ok_caller("Story From OpenRouter"),
        }
    ).generate_story("coffee delivery")
    assert res4.provider_used == "openrouter"
    assert res4.used_fallback is True

    # Step 5: all 4 fail -> local recipe succeeds cleanly
    res5 = await StoryChainOrchestrator(
        callers={
            "gemini": fail_rate_limit,
            "gemini-lite": fail_server,
            "groq": fail_timeout,
            "openrouter": fail_timeout,
        }
    ).generate_story("Dinner food delivery from kitchen to doorstep")
    assert res5.provider_used == "local"
    assert res5.used_fallback is True
    assert res5.notice == "Made with the backup helper"
    assert 5 <= len(res5.story.chapters) <= 7


@pytest.mark.asyncio
async def test_validation_repair_runs_at_most_once_then_falls_through():
    calls_per_provider: dict[str, int] = {"gemini": 0, "gemini-lite": 0}

    async def gemini_repaired(sys_p: str, usr_p: str, timeout_s: float) -> str:
        calls_per_provider["gemini"] += 1
        if calls_per_provider["gemini"] == 1:
            return json.dumps(_valid_story_payload(title="Bad gRPC story"))
        return json.dumps(_valid_story_payload(title="Fixed Plain Story"))

    res = await StoryChainOrchestrator(callers={"gemini": gemini_repaired}).generate_story("shop")
    assert calls_per_provider["gemini"] == 2
    assert res.provider_used == "gemini"
    assert res.story.title == "Fixed Plain Story"

    calls_per_provider["gemini"] = 0

    async def gemini_always_invalid(sys_p: str, usr_p: str, timeout_s: float) -> str:
        calls_per_provider["gemini"] += 1
        return json.dumps(_valid_story_payload(title="Always bad p99 jargon"))

    async def lite_ok(sys_p: str, usr_p: str, timeout_s: float) -> str:
        calls_per_provider["gemini-lite"] += 1
        return json.dumps(_valid_story_payload(title="Lite Clean Story"))

    res_fallthrough = await StoryChainOrchestrator(
        callers={"gemini": gemini_always_invalid, "gemini-lite": lite_ok}
    ).generate_story("shop")
    assert calls_per_provider["gemini"] == 2  # initial + 1 repair max
    assert calls_per_provider["gemini-lite"] == 1
    assert res_fallthrough.provider_used == "gemini-lite"
    assert res_fallthrough.fallback_reason == "invalid_output"


@pytest.mark.asyncio
async def test_story_maps_onto_single_graph_schema_in_db_and_endpoint(client: AsyncClient, monkeypatch):
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    monkeypatch.setattr(settings, "GROQ_API_KEY", "")
    monkeypatch.setattr(settings, "OPENROUTER_API_KEY", "")

    reg = await client.post(
        "/api/v1/auth/register",
        json={"email": "story_schema_tester@example.com", "password": "password123", "name": "Story Tester"},
    )
    assert reg.status_code in (200, 201)
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Endpoint test
    res = await client.post(
        "/api/ai/generate-story",
        headers=headers,
        json={"prompt": "Food delivery from kitchen to doorstep"},
    )
    assert res.status_code == 200
    payload = res.json()
    assert payload["provider_used"] == "local"
    assert payload["used_fallback"] is True
    assert payload["notice"] == "Made with the backup helper"
    assert 5 <= len(payload["story"]["chapters"]) <= 7
    assert 8 <= len(payload["story"]["actors"]) <= 14

    # DB schema persistence check: actors -> nodes, links -> edges, chapters -> stages
    spec = build_local_story("Food delivery from kitchen to doorstep")
    bundle = story_to_graph_bundle(spec)

    async with db_session.async_session_factory() as db:
        u_res = await db.execute(select(User).where(User.email == "story_schema_tester@example.com"))
        user = u_res.scalar_one()
        proj = Project(owner_id=user.id, name="Bakery Test")
        db.add(proj)
        await db.flush()

        scene = Scene(
            project_id=proj.id,
            title=bundle["title"],
            template_type="linear_pipeline",
            config_json=bundle["config_json"],
            status="draft",
        )
        db.add(scene)
        await db.flush()

        for idx, stg in enumerate(bundle["stages"]):
            db.add(
                Stage(
                    scene_id=scene.id,
                    order_index=idx,
                    title=stg["title"],
                    description=stg["description"],
                    color=stg["color"],
                    focus_node_ids=[],
                    focus_edge_ids=[],
                    camera_keyframe=stg["camera_keyframe"],
                )
            )
        await db.flush()
        await sync_scene_graph(db, scene, explicit_nodes=bundle["nodes"], explicit_edges=bundle["edges"])
        await db.commit()

        loaded = (
            await db.execute(
                select(Scene)
                .where(Scene.id == scene.id)
                .options(selectinload(Scene.nodes), selectinload(Scene.edges), selectinload(Scene.stages))
            )
        ).scalar_one()

        assert len(loaded.nodes) == len(spec.actors)
        assert len(loaded.edges) == len(spec.links)
        assert len(loaded.stages) == len(spec.chapters)
        first_node = next(n for n in loaded.nodes if n.label == spec.actors[0].plainName)
        assert first_node.node_type == spec.actors[0].kind
        assert first_node.meta["role"] == spec.actors[0].role
        assert first_node.meta["action"]
        assert loaded.stages[0].description == spec.chapters[0].caption
        assert len(loaded.stages[0].focus_node_ids) >= 1
        assert len(loaded.stages[0].focus_edge_ids) >= 1
        assert loaded.stages[0].camera_keyframe["action"] == spec.chapters[0].action

    # Confirm assemble() additive contract
    assembled = assemble({"building": "online_store", "audience": "customers", "capabilities": ["payments"]})
    assert "story" in assembled
    assert 5 <= len(assembled["story"]["chapters"]) <= 7
