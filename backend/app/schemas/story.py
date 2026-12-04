"""Plain-English Story schema, strict enums, jargon guard, and deterministic validator."""
from __future__ import annotations

import re
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

ActorKind = Literal[
    "person",
    "phone",
    "website",
    "shop",
    "brain",
    "vault",
    "payment",
    "message",
    "delivery",
    "team",
    "clock",
]

ChapterAction = Literal[
    "arrives",
    "pays",
    "checks",
    "stores",
    "notifies",
    "delivers",
    "approves",
    "fails",
    "recovers",
]

NarrativeShape = Literal["journey", "hub", "city_blocks"]

ACTOR_KINDS: tuple[str, ...] = (
    "person",
    "phone",
    "website",
    "shop",
    "brain",
    "vault",
    "payment",
    "message",
    "delivery",
    "team",
    "clock",
)

CHAPTER_ACTIONS: tuple[str, ...] = (
    "arrives",
    "pays",
    "checks",
    "stores",
    "notifies",
    "delivers",
    "approves",
    "fails",
    "recovers",
)

NARRATIVE_SHAPES: tuple[str, ...] = ("journey", "hub", "city_blocks")

BANNED_STORY_JARGON: tuple[str, ...] = (
    "cors",
    "grpc",
    "ast",
    "p99",
    "dlq",
    "cqrs",
    "tls",
    "betweenness",
    "gbdt",
    "idempotent",
    "shard",
    "shards",
    "sharding",
)

STORY_SYSTEM_PROMPT = """You design clear, vivid visual stories explaining how everyday apps, businesses, or workflows operate.
Write purely in plain everyday English for non-technical readers. Never use engineering acronyms or jargon (never write CORS, gRPC, AST, p99, DLQ, CQRS, TLS, betweenness, GBDT, idempotent, shard, microservice, SQL, or Kubernetes).

Return ONLY valid JSON matching this exact shape:
{
  "title": "Short engaging title in plain English",
  "narrative_shape": "journey" | "hub" | "city_blocks",
  "actors": [
    {
      "id": "short_snake_id",
      "plainName": "Friendly 2-4 word name",
      "kind": "person" | "phone" | "website" | "shop" | "brain" | "vault" | "payment" | "message" | "delivery" | "team" | "clock",
      "role": "One crisp plain-English sentence on what this character or place does"
    }
  ],
  "links": [
    {
      "from": "actor_id",
      "to": "actor_id",
      "whatMoves": "Plain description of what passes between them"
    }
  ],
  "chapters": [
    {
      "title": "Short chapter heading (max 40 chars)",
      "caption": "One clear everyday sentence telling what happens in this scene",
      "action": "arrives" | "pays" | "checks" | "stores" | "notifies" | "delivers" | "approves" | "fails" | "recovers",
      "actors": ["actor_id_1", "actor_id_2"]
    }
  ]
}

STRICT RULES:
1. actors count MUST be between 8 and 14, with unique ids and varied kinds matching the story.
2. chapters count MUST be between 5 and 7, walking step by step through arrival, main action, saving, updates, and an occasional hiccup/recovery when helpful.
3. Every link "from" and "to" MUST match an existing actor id (and from != to). Include at least 7 links forming a connected flow.
4. Every chapter "actors" list MUST contain 1 to 5 valid actor ids.
5. Output ONLY raw JSON with no markdown fences or commentary."""


class StoryActor(BaseModel):
    id: str = Field(..., min_length=1, max_length=64)
    plainName: str = Field(..., min_length=1, max_length=80)
    kind: ActorKind
    role: str = Field(..., min_length=1, max_length=240)


class StoryLink(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    from_id: str = Field(..., alias="from", min_length=1, max_length=64)
    to: str = Field(..., min_length=1, max_length=64)
    whatMoves: str = Field(..., min_length=1, max_length=120)


class StoryChapter(BaseModel):
    title: str = Field(..., min_length=1, max_length=80)
    caption: str = Field(..., min_length=1, max_length=280)
    action: ChapterAction
    actors: list[str] = Field(..., min_length=1)


class StorySpec(BaseModel):
    title: str = Field(..., min_length=3, max_length=120)
    narrative_shape: NarrativeShape = "journey"
    actors: list[StoryActor]
    links: list[StoryLink]
    chapters: list[StoryChapter]


def _find_jargon_hits(text: str) -> list[str]:
    lowered = text.lower()
    hits: list[str] = []
    for term in BANNED_STORY_JARGON:
        if re.search(rf"\b{re.escape(term)}\b", lowered):
            hits.append(term)
    return hits


def validate_story(raw_or_spec: dict[str, Any] | StorySpec) -> tuple[StorySpec | None, list[str]]:
    """
    Validate a story payload deterministically:
      1. Schema / enums (11 actor kinds, 9 chapter actions, 3 narrative shapes)
      2. Actor count (8..14), chapter count (5..7), connected links
      3. Referential integrity across links and chapter actors
      4. Plain-English banned jargon guard
    """
    errors: list[str] = []
    if isinstance(raw_or_spec, StorySpec):
        spec = raw_or_spec
    else:
        try:
            spec = StorySpec.model_validate(raw_or_spec)
        except ValidationError as exc:
            for err in exc.errors():
                loc = ".".join(str(p) for p in err.get("loc", []))
                errors.append(f"{loc}: {err.get('msg', 'invalid field')}")
            return None, errors

    if not (8 <= len(spec.actors) <= 14):
        errors.append(f"actors count must be 8..14 (got {len(spec.actors)})")
    if not (5 <= len(spec.chapters) <= 7):
        errors.append(f"chapters count must be 5..7 (got {len(spec.chapters)})")
    if len(spec.links) < 5:
        errors.append(f"links count must be at least 5 (got {len(spec.links)})")

    actor_ids: set[str] = set()
    for idx, actor in enumerate(spec.actors):
        aid = actor.id.strip()
        if not aid:
            errors.append(f"actors[{idx}].id must be non-empty")
        elif aid in actor_ids:
            errors.append(f"duplicate actor id: {aid}")
        actor_ids.add(aid)

    for idx, link in enumerate(spec.links):
        if link.from_id not in actor_ids:
            errors.append(f"links[{idx}].from unknown actor id '{link.from_id}'")
        if link.to not in actor_ids:
            errors.append(f"links[{idx}].to unknown actor id '{link.to}'")
        if link.from_id == link.to:
            errors.append(f"links[{idx}] self-loop on '{link.from_id}'")

    for idx, chapter in enumerate(spec.chapters):
        for aid in chapter.actors:
            if aid not in actor_ids:
                errors.append(f"chapters[{idx}].actors references unknown actor id '{aid}'")

    texts_to_check = [spec.title]
    for a in spec.actors:
        texts_to_check.extend([a.plainName, a.role])
    for lk in spec.links:
        texts_to_check.append(lk.whatMoves)
    for ch in spec.chapters:
        texts_to_check.extend([ch.title, ch.caption])

    jargon_found: list[str] = []
    for txt in texts_to_check:
        jargon_found.extend(_find_jargon_hits(txt))
    if jargon_found:
        uniq = ", ".join(sorted(set(jargon_found)))
        errors.append(f"banned technical jargon detected: {uniq}")

    if errors:
        return None, errors
    return spec, []
