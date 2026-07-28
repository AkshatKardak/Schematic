# idea.md — Product Explainer Engine

## 1. What This Is

A platform where startups turn technical product workflows (data pipelines, order fulfillment, hardware/signal flows) into interactive, scroll-driven 3D explainers — instead of static screenshots, bullet lists, or expensive one-off explainer videos.

Core loop: describe a process as a sequence of stages → pick a preset 3D flow template → the platform renders a scroll-driven animated explainer → publish and share a link or embed it.

## 2. Problem

Technical/B2B products are hard to explain on a website because the product IS a process — data moving through a pipeline, packages through a warehouse, signals through hardware. Text and screenshots don't communicate flow. Custom animated explainers from agencies are slow and expensive. There is no self-serve tool for "describe your flow → get an animated explainer."

## 3. Why Build It

- Real, recurring need for technical/B2B startups writing landing pages.
- Forces genuine system design: a scene schema, a rendering pipeline, a small markdown→scene compiler — not just visuals.
- Scoped as a multi-tenant SaaS product (auth, projects, storage, analytics), not a one-off demo.
- Plays to an existing strength: animated/3D frontend work (Three.js, GSAP) combined with full-stack backend engineering.
- Scoped to be finishable: **preset flow templates instead of a generic node editor** is the key scope-control decision (see Section 6).

## 4. Target User

Startup founders/marketers/devs who need to explain a technical product flow on their website or in a pitch, without commissioning custom animation work or building 3D scenes by hand.

## 5. Core Features (MVP)

1. **Flow Template Library** — 4 preset topologies: Linear Pipeline, Hub-and-Spoke, Warehouse Grid, Branching Flow. No freeform node graph.
2. **Scene Builder** — form-based stage editor (name, description, icon, color, media) with a live 3D preview.
3. **Scroll-Driven Explainer Playback** — camera + object animation synced to scroll position (deterministic, replayable).
4. **Presentation Mode** — same scene, click/arrow-key advanced, full-screen, for live pitches.
5. **Project & Asset Management** — multi-project accounts, S3-based asset upload, shareable link + embeddable iframe per published scene.
6. **Analytics Dashboard** — views, scroll-completion rate, per-stage drop-off.
7. **Markdown-to-Scene Compiler** — define a scene via structured markdown/YAML instead of the form UI; version-controllable.

## 6. Explicitly Out of Scope (v1)

- Freeform/generic node-and-connector editor (arbitrary graph topology)
- Real-time multi-user co-editing (CRDT/OT sync)
- Custom 3D model uploads (built-in icon/asset library only)
- Team roles/permissions beyond single-owner + invite-to-view
- Video/MP4 export (web-embed only in v1)

These are Phase 2 candidates, not MVP requirements.

## 7. User Workflow

```
Sign up → Create project → Select flow template → Build scene
(add/reorder stages, live 3D preview) → Configure scroll pacing
→ Publish (get share link + embed snippet) →
  ├─ Viewer (scroll-driven playback)
  └─ Presentation Mode (click-through)
→ Analytics dashboard (views, completion %, drop-off)
```

## 8. Data Model

- **User**: id, email, password_hash, name, created_at
- **Project**: id, owner_id, name, description, visibility, created_at, updated_at
- **Scene**: id, project_id, template_type (linear_pipeline | hub_spoke | warehouse_grid | branching), config_json, status (draft | published | archived), share_slug
- **Stage**: id, scene_id, order_index, title, description, icon_asset_id, media_asset_id, color
- **Asset**: id, project_id, type (icon | image | video), s3_key, uploaded_at
- **AnalyticsEvent**: id, scene_id, session_id, event_type (view | stage_reached | scroll_complete), stage_index, timestamp

Scene config JSON schema:
```json
{
  "template": "linear_pipeline",
  "stages": [
    { "title": "Order Placed", "icon": "cart", "description": "..." }
  ],
  "theme": { "primary": "#A67C3D", "background": "#0E2238" }
}
```

## 9. Architecture

```
React (Scene Builder / Viewer / Dashboard)
        │  REST (JSON)
        ▼
FastAPI backend (auth, projects, scenes, stages, assets, analytics)
        │
        ├─ PostgreSQL  (users, projects, scenes, stages, analytics events)
        └─ S3-compatible storage  (icons, media assets, via presigned URLs)
```

Rendering pipeline (frontend): `Scene JSON → Template Resolver → Stage Mapper → React Three Fiber scene → GSAP ScrollTrigger binds scroll position to camera/object/label animation`.

## 10. Tech Stack

**Frontend:** React (Vite) + TypeScript, React Three Fiber + drei, GSAP + ScrollTrigger, Tailwind CSS (custom tokens, no default palette), Zustand (builder state), React Query, React Hook Form + Zod.

**Backend:** FastAPI (Python 3.11+, async), SQLAlchemy async + Alembic, PostgreSQL, S3-compatible object storage (Cloudflare R2), JWT auth, Pydantic v2.

**Deployment:** Vercel (frontend), Railway/Render (backend + managed Postgres), Cloudflare R2 (storage), GitHub Actions (CI).

## 11. Design System

Grounding concept: engineering schematics / technical drafting (not generic SaaS/AI-site defaults — no purple gradients, no glassmorphism, no floating blobs).

| Token | Hex | Use |
|---|---|---|
| blueprint-ink | #0E2238 | Primary background (hero, 3D canvas, Viewer) |
| blueprint-paper | #F4F2EC | Light sections, docs panels, cards |
| chalk-line | #C9D6E3 | Wireframe lines, CAD grids, connector strokes |
| graphite-text | #1A2530 | Primary text on light backgrounds |
| graphite-muted | #6C7785 | Secondary text, metadata, inactive labels |
| brass | #A67C3D | Primary accent — CTAs, active states, the animated flow packet |
| polished-brass | #C99A52 | Hover state for brass elements |
| signal-cyan | #4CB8C4 | Live/selected/active indicators — never a primary brand color |
| signal-amber | #D99A3C | Warnings, pending states, loading indicators |
| oxide-red | #B55239 | Errors, failed validation, destructive actions |
| olive-success | #6E8B5C | Success, completed stages, published projects |
| steel-border | #30465C | Borders, panel outlines, viewport frames |

Semantic mapping (fixed across frontend AND backend naming): `success → olive-success`, `warning/pending → signal-amber`, `error → oxide-red`, `live/active → signal-cyan`, `primary action → brass`. Backend status enums should use plain-English names that map 1:1 to this (e.g. scene status `draft | published | archived`), not arbitrary codes the frontend has to translate.

Typography: display = geometric technical grotesk (Neue Machina / General Sans / Space Grotesk fallback), body = humanist sans (Inter), data/labels = monospace (JetBrains Mono / IBM Plex Mono).

Signature element: hero is a live exploded-schematic assembly (wireframe nodes assemble into a connected pipeline diagram via brass connector-lines snapping into place, driven by first scroll) — not a screenshot or chat-mockup hero. Loading state is this same draw-in animation, not a spinner.

Reference for scroll storytelling mechanics only (not content/loader/sections): sazabi.com — pinned full-viewport numbered sections, horizontal reveal transitions, tap-to-explore framing.

## 12. Build Phases

1. Auth + project CRUD + DB schema (no 3D yet)
2. One flow template (Linear Pipeline) end-to-end: builder → JSON → 3D render
3. Scroll-driven playback (GSAP ScrollTrigger) on that template
4. Remaining 3 templates
5. Asset upload (S3) + Presentation Mode
6. Analytics dashboard + markdown-to-scene compiler
7. Polish: sharing/embed snippet, landing page, deploy

## 13. Non-Negotiables / Guardrails for the Agent

- Do not build a generic/freeform node editor — templates only (Section 6).
- Do not implement real-time multi-user editing.
- Use only the design tokens in Section 11 — no default Tailwind palette colors.
- Status/state naming must be identical in frontend copy and backend enums (Section 11 semantic mapping).
- Keep 3D/motion budget high on: marketing hero, template gallery, Viewer, Presentation Mode. Keep it low on: Dashboard, Scene Builder form side, Analytics — these should look like a professional instrument panel, not a spectacle.
- No fake logos, testimonials, or invented metrics in any copy.
- Respect `prefers-reduced-motion` everywhere pinned/scroll-jacked animation is used.
