<p align="center">
  <img src="frontend/public/Navbar.png" alt="Schematic Navigation Header" width="100%" />
</p>

# Schematic

**Describe or tap what you're building. Watch it assemble in 3D. Press Play to see data flow. Press Break it to see what fails. Share the link.**

Interactive 3D system maps built deterministically from three skippable choices or real specs (Docker Compose, OpenAPI), with exact graph single-point-of-failure checks and continuous scroll choreography.

<p align="center">
  <a href="#problem-statement">Problem Statement</a> ·
  <a href="#how-it-works">How It Works</a> ·
  <a href="#core-capabilities">Core Capabilities</a> ·
  <a href="#architecture-and-folder-structure">Architecture & Folder Structure</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#how-to-clone-and-run">How to Clone and Run</a> ·
  <a href="#author--credits">Author & Credits</a>
</p>

---

## Problem Statement

Most system diagrams break down quickly in two ways:

1. **Too much technical jargon too early**: Non-engineers and mixed product teams are forced to pick protocols, orchestrators, and replicas before they can even see how requests move from user to database.
2. **Static boxes hide failure impact**: Flat 2D boxes rarely answer the practical question stakeholders ask before launch: *"If this single database or gateway goes down, how many services stop working?"*

---

## How It Works

1. **Tap 3 Choices or Import Real Specs**: Choose *what you're building*, *who uses it*, and *what capabilities it needs* (every step skippable, zero LLM API keys required), or paste a **Docker Compose** / **OpenAPI** spec directly (`backend/app/services/architecture/registry.py`, `backend/app/services/ai/parsers.py`).
2. **Watch It Assemble in 3D**: A single continuous, GPU-instanced Three.js world (`frontend/src/three/World.tsx`) transitions smoothly across all landing sections without mounting multiple WebGL canvases or video loops.
3. **Press Play**: Inspect typed connections and latency-scaled packet flow across deduplicated system `nodes` and `edges` tables (`backend/app/models/node.py`, `backend/app/models/edge.py`), with `stages` acting as camera/focus presets (`focus_node_ids`, `focus_edge_ids`, `camera_keyframe`).
4. **Press Break It**: Run exact graph failure checks (`GET /api/scenes/{id}/spofs`) using articulation points, dominator trees from ingress, min-cut, and direct removal simulation (`backend/app/ml/graph_intelligence.py`)—alongside an interactive client-side load/outage simulator (`frontend/src/components/BreakItSection.tsx`, `frontend/src/lib/simulationEngine.ts`) to see plain-English outage impact.
5. **Share the Link**: Publish a read-only public 3D interactive link (`/p/{share_slug}`).

---

## Core Capabilities

- **Continuous 6-Scene Instanced 3D World**: `frontend/src/three/World.tsx` renders one lazy-loaded `<Canvas>` across `document.body` using `InstancedMesh` nodes, wireframe cages, packets, and ambient particles with automatic GPU/software-renderer tiering (`frontend/src/three/performanceTier.ts`: `high`, `mid`, `low`).
- **First-Class Graph Persistence (`nodes`, `edges`, `stages`)**: Alembic migration `0008_graph_nodes_edges.py` lifts and deduplicates nodes/edges out of `scene.config_json` into relational `nodes` and `edges` tables while migrating per-stage `focus_node_ids`, `focus_edge_ids`, and `camera_keyframe` columns.
- **Exact Deterministic SPOF Analysis**: Active single-point-of-failure checks (`backend/app/ml/graph_intelligence.py` & `GET /api/scenes/{scene_id}/spofs`) are implemented directly in Python (no NetworkX dependency) via:
  - Tarjan articulation point detection
  - Cooper–Harvey–Kennedy iterative dominator trees rooted at ingress nodes
  - Direct single-node removal reachability simulation & min-cut calculation, producing concrete findings such as `"payments-db is a single point of failure: removing it disconnects 4 of 7 services from ingress."`
- **Deterministic Composable Assembly + Optional AI Pre-Selection**:
  - `POST /api/scenes/assemble` constructs validated, deduplicated node/edge graphs in milliseconds with `GEMINI_API_KEY` and `GROQ_API_KEY` unset.
  - `POST /api/scenes/suggest-chips` and template routing use strict word-boundary matching (`re.search(r"\b...\b", ...)`) so words like `email` or `metadata` never falsely trigger AI/LLM or ETL templates.
  - When external keys are provided, `CompositeAIProvider` tries `gemini-3.6-flash` and falls back to Groq `llama-3.3-70b-versatile` before deterministic templates (`backend/app/services/ai/providers.py`).
- **Interactive Client-Side Chaos & Outage Deck**: `frontend/src/lib/simulationEngine.ts` computes illustrative latency, error rates, and circuit-breaker transitions (`CLOSED`, `HALF-OPEN`, `TRIPPED`) in browser memory from user sliders and stage outage toggles (it does not probe live production infrastructure).
- **Offline Reference ML Classifier (Disabled in Active API)**: An offline GBDT training script (`backend/app/ml/train_failure_critical_model.py`, `2,835` simulated node samples in `backend/app/ml/model_metadata.json`) remains in the repository for reference only; `/ml/model` is disabled by default (`ENABLE_LEGACY_ML_MODEL=false`) and active SPOF checks never rely on GBDT predictions.

---

## Architecture and Folder Structure

Schematic pairs a React 19 + TypeScript + Vite frontend (React Three Fiber v9, `@react-three/drei`, `@react-three/postprocessing`, Three.js r185, GSAP ScrollTrigger) with an async FastAPI + SQLAlchemy 2.0 + Alembic + PostgreSQL 16 backend.

```text
product/
├── .github/workflows/ci.yml                 # CI checks (backend pytest + frontend build/lint/test)
├── backend/
│   ├── alembic/versions/                    # Migrations 0001..0008 (0008_graph_nodes_edges.py)
│   ├── app/
│   │   ├── api/                             # FastAPI route handlers (scenes, ai, simulations, public, export...)
│   │   ├── ml/
│   │   │   ├── graph_intelligence.py        # PageRank, Brandes betweenness, articulation, dominator tree, min-cut
│   │   │   └── train_failure_critical_model.py # Offline-only synthetic training script (unused at runtime)
│   │   ├── models/                          # User, Project, Scene, Stage, Node, Edge, Simulation, ...
│   │   └── services/
│   │       ├── architecture/registry.py     # Deterministic 3-tap assembly registry & chip suggester
│   │       ├── graph_service.py             # Deduplicated Node/Edge sync + stage focus mapping
│   │       └── ai/
│   │           ├── providers.py             # Word-boundary templates + optional Gemini / Groq fallback
│   │           ├── parsers.py               # OpenAPI, Docker Compose, SQL DDL, and Mermaid parsers
│   │           └── copilot.py               # Graph-grounded architecture Q&A
│   ├── tests/                               # Backend pytest suite (154 tests)
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── e2e/                                 # Playwright corridor, mobile canvas & motion specs
│   ├── src/
│   │   ├── three/
│   │   │   ├── World.tsx                    # Single continuous 6-scene instanced R3F WebGL world
│   │   │   └── performanceTier.ts           # High / Mid / Low rendering tier heuristic
│   │   ├── components/
│   │   │   ├── QuickAssembleWizard.tsx      # 3-tap zero-jargon builder + Play / Break it / Share actions
│   │   │   ├── BreakItSection.tsx           # Interactive plain-English failure & load simulator section
│   │   │   ├── ChaosControlDeck.tsx         # Interactive traffic/latency sliders + Advanced metrics toggle
│   │   │   ├── GraphFlow3DScene.tsx         # Public viewer interactive 3D graph canvas
│   │   │   └── studio/CanvasViewport.tsx    # Studio editor 3D viewport
│   │   ├── lib/
│   │   │   ├── graphLayout3D.ts             # Sugiyama 3D layered layout + camera corridor constraints
│   │   │   ├── featureFlags.ts              # Visibility flags for secondary workspaces
│   │   │   └── simulationEngine.ts          # Deterministic in-browser outage & latency model
│   │   ├── pages/                           # Landing, Dashboard, AIGenerateWorkspace, SceneBuilder, Viewer
│   │   └── test/                            # Vitest suite (18 test files, 97 tests)
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.ts
└── docker-compose.yml
```

---

## Tech Stack

| Category | Verified Implementation |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, React Three Fiber (`@react-three/fiber` v9), `@react-three/drei`, `@react-three/postprocessing`, Three.js (`0.185.x`), GSAP ScrollTrigger, Tailwind CSS, Zustand, TanStack Query |
| **Backend** | FastAPI, Python 3.12, SQLAlchemy 2.0 (async), Alembic (`0008`), Pydantic v2, PostgreSQL 16 (production) / SQLite + aiosqlite (tests) |
| **Graph Intelligence** | Pure Python algorithms in `graph_intelligence.py` (Tarjan articulation points & SCC, Cooper–Harvey–Kennedy dominator tree, min-cut, Brandes betweenness, PageRank) |
| **Creation & Parsers** | Composable Python registry (`services/architecture/registry.py`), deterministic YAML/OpenAPI/Compose/SQL/Mermaid parsers (`parsers.py`), optional Gemini (`gemini-3.6-flash`) & Groq (`llama-3.3-70b-versatile`) |
| **Export & Ops** | PDF (`reportlab`) & PPTX (`python-pptx`) exporters, Prometheus `/metrics`, OpenTelemetry tracing, WebSockets |

---

## How to Clone and Run

### Quickstart (Docker Compose)

```bash
git clone https://github.com/AkshatKardak/Schematic.git
cd Schematic
docker compose up --build
```

- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:8000](http://localhost:8000)
- **Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)

### Local Development & Verification

```bash
# Backend
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
pytest -q
ruff check .

# Frontend
cd ../frontend
npm install
npx tsc -b
npx vitest run
npm run lint
npm run build
```

---

<div align="center">

### Living 3D System Maps for Everyone Building Software

Engineered by [Akshat Kardak](https://github.com/AkshatKardak) · Released under the [MIT License](LICENSE)

</div>
