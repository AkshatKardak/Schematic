<p align="center">
  <img src="frontend/public/Navbar.png" alt="Schematic Logo" width="100%" />
</p>

# Schematic

Interactive 3D system mapping, deterministic single-point-of-failure graph diagnostics, and real-time chaos exploration for modern software architectures.

<p align="center">
  <a href="#problem-statement">Problem Statement</a> ·
  <a href="#solution">Solution</a> ·
  <a href="#core-features">Core Features</a> ·
  <a href="#unique-features">Unique Features</a> ·
  <a href="#system-architecture-and-folder-structure">System Architecture and Folder Structure</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#measured">Measured</a> ·
  <a href="#how-to-clone-and-run">How to Clone and Run</a>
</p>

---

## Problem Statement

Static architecture diagrams break down as systems grow and evolve. Teams draw boxes and arrows in 2D canvas tools that quickly drift out of sync with deployed services, turning living infrastructure into outdated documentation.

Flat diagrams also obscure how requests actually move through a system. Without clear visibility into dependencies, fan-in bottlenecks, and failover boundaries, mixed technical and non-technical stakeholders struggle to see why an outage cascades across services or which shared component creates hidden operational risk.

At creation time, existing architecture tools force users to navigate protocols, replicas, and infrastructure syntax upfront—or depend heavily on ungrounded AI prompts—making early design exploration unnecessarily opaque and brittle.

---

## Solution

Schematic delivers an interactive 3D architecture workspace and deterministic graph analysis engine that unites guided creation, real-spec parsing, continuous scroll-driven 3D storytelling, and one-click shareable walkthroughs.

Instead of asking an external language model to invent raw node layouts from scratch, Schematic stores systems as normalized relational graphs with dedicated stage camera presets and validates structural resilience directly against graph topology.

The workflow operates across four structured stages:

1. Guided Assembly or Spec Import: Build a complete architecture from three skippable choices with sensible silent defaults—or import OpenAPI, Docker Compose, SQL DDL, or Mermaid specifications directly—without requiring external AI keys.
2. Relational Graph Persistence: Persist deduplicated system components and typed connections alongside ordered stage focus presets so shared infrastructure is modeled once across every scene step.
3. Exact Resilience and Failure Diagnostics: Analyze ingress dominator trees, articulation points, min-cut failure impact, and simulated load/outage scenarios to pinpoint which components break downstream workflows.
4. Continuous 3D Delivery and Sharing: Render a unified, GPU-tiered WebGL canvas and publish read-only interactive walkthrough links for review and presentation.

---

## Core Features

- Continuous 3D World Canvas: Renders one persistent lazy-loaded WebGL viewport across all six landing narrative sections using instanced meshes, adaptive performance tiering, and smooth camera transitions.
- Guided Three-Tap Architecture Builder: Assembles validated system graphs from three optional plain-language questions covering system type, audience, and capabilities with transparent defaults.
- Structured Specification Importers: Parses Docker Compose manifests, OpenAPI specifications, SQL DDL schemas, and Mermaid flowcharts deterministically into structured component graphs.
- First-Class Graph Persistence: Stores deduplicated service nodes, typed protocol edges, latencies, and per-stage camera/focus presets in relational database tables with idempotent migrations.
- Deterministic Single-Point-of-Failure Analysis: Computes exact Tarjan articulation points, ingress dominator trees, min-cut impact, and node-removal disconnect counts in human-readable findings.
- Interactive Break-It Simulator: Lets users toggle component outages, adjust simulated request rates, and inspect browser-modeled recovery and bottleneck behavior in real time or plain English.
- Optional AI Prompt Assistance: Uses strict word-boundary matching to pre-select capabilities from free-text descriptions locally, with optional Gemini and Groq provider fallbacks when API keys are configured.
- Shareable Interactive Viewer and Deck Export: Publishes read-only share links for walkthrough and presentation views and exports structured architecture documentation cleanly to PDF.

---

## Unique Features

- Continuous single-canvas scroll choreography: eliminates static section cutoffs and mobile image fallbacks by coordinating all six narrative phases within one GPU-instanced Three.js scene tree on document scroll.
- Exact graph SPOF verification: replaces black-box classifier guesses in active topology checks with deterministic articulation-point, dominator-tree, min-cut, and single-node removal simulation over real nodes and edges.
- Corridor-constrained hero composition: projects 3D node positions mathematically into viewport NDC space to keep primary nodes framed inside the right corridor without overlapping foreground headlines.
- Word-boundary template & chip matching: avoids false-positive routing bugs where substrings such as email or metadata trigger unrelated AI or data-lake templates.
- Zero-key offline readiness: operates end-to-end across creation, graph analysis, 3D inspection, and publishing even when no external LLM keys are configured.

---

## System Architecture and Folder Structure

Schematic uses a decoupled full-stack architecture built for real-time 3D rendering in the browser and transactional graph storage on the server. The frontend is a React 19 single-page application bundled with Vite 8 and TypeScript, while the backend exposes an asynchronous FastAPI REST layer backed by SQLAlchemy 2.0, Alembic migrations, and PostgreSQL (with automatic in-memory/file SQLite support for tests and local runs).

```text
Schematic/
├── .github/
│   └── workflows/          # CI pipelines for backend pytest and frontend build/lint/test/e2e
├── backend/
│   ├── alembic/            # Alembic environment and schema/data migrations (0001..0008)
│   ├── app/
│   │   ├── api/            # FastAPI route handlers (auth, projects, scenes, stages, ai, public, export)
│   │   ├── core/           # Configuration settings, JWT/Clerk security helpers, rate limits, metrics
│   │   ├── db/             # Async SQLAlchemy engine, base models, and session management
│   │   ├── ml/             # Pure-Python graph topology algorithms and offline reference scripts
│   │   ├── models/         # ORM entities (User, Project, Scene, Stage, Node, Edge, Simulation, ...)
│   │   ├── schemas/        # Pydantic v2 validation and serialization contracts
│   │   └── services/       # Graph sync, deterministic registry, AI cascade, parsers, PDF/PPTX exporters
│   ├── tests/              # Pytest API, migration, graph SPOF, and registry unit/integration suite
│   ├── Dockerfile
│   └── requirements.txt
├── docs/                   # Design specifications
├── frontend/
│   ├── e2e/                # Playwright hero corridor, continuous scroll, and smoke specs
│   ├── public/             # Static public images and icons
│   ├── src/
│   │   ├── components/     # Landing narrative panels, studio canvas controls, wizard, and modals
│   │   ├── hooks/          # Motion, WebGL/socket, and theme hooks
│   │   ├── lib/            # Sugiyama 3D layout math, camera corridor constraints, simulation & health engines
│   │   ├── pages/          # Landing showcase, Dashboard, Builder, Quick Generate/Import, Viewer
│   │   ├── stores/         # Zustand UI, auth, and project stores
│   │   ├── test/           # Vitest component, layout, and integration suites
│   │   └── three/          # Instanced 6-scene World renderer and GPU performance tier detection
│   ├── Dockerfile
│   ├── package.json
│   └── vite.config.ts
├── scripts/                # Development utility scripts
├── .env.docker.example
└── docker-compose.yml
```

---

## Screenshots

### 1. Interactive 3D CAD Blueprint Canvas
![3D CAD Architecture Blueprint](screenshots/studio_blueprint.png)
*Interactive 3D viewport featuring protocol-colored conduits, animated packet streams, and dynamic grid floor.*

### 2. Conversational Architecture Copilot & Radar
![AI Architecture Copilot](screenshots/copilot_radar.png)
*Query assistant highlighting single points of failure, throughput bottlenecks, and security boundaries.*

### 3. Real-Time Chaos & Failure Simulation Deck
![Chaos Control Deck](screenshots/chaos_simulation.png)
*Traffic load injection, network latency controls, outage switches, and live circuit breaker telemetry.*

### 4. Parametric Topology Presets
![Topology Templates](screenshots/topology_templates.png)
*Parametric 3D layouts for Linear Pipelines, Hub & Spoke networks, Warehouse Grids, and Microservices DAGs.*

---

## Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Three.js, React Three Fiber, Drei, Postprocessing, Tailwind CSS, GSAP, Zustand, TanStack Query |
| Backend | FastAPI, Python 3.12, SQLAlchemy 2.0, Pydantic v2, Alembic, PostgreSQL, SQLite |
| Analysis & Parsing | NumPy, scikit-learn, Joblib, PyYAML, sqlglot |
| Auth, Export & Infra | Clerk, Google Gemini API, Groq API, Resend API, ReportLab, python-pptx, Docker, Playwright, Vitest, pytest |

---

## Measured

| Metric | Measured Result | Conditions / Target | Reproduce Command |
|---|---|---|---|
| Date / Commit Baseline | `2026-12-04` · `0e535d2` *(pre-bundle fix baseline)* | Linux x86\_64, Node `v22.23.5`, npm `10.9.9` | `git rev-parse --short HEAD && node -v && npm -v` |
| Frontend Tests | `100 passed`, `1 skipped` (`101` total across `19` files) in `9.51s` | jsdom (`WebGL` projection test skips in jsdom and runs in Playwright E2E) | `cd frontend && npx vitest run --reporter=basic` |
| Backend Tests & Lint | `159 passed`, `0` lint issues | In-memory SQLite (`ruff check .` + `pytest -q`) | `cd backend && TEST_DATABASE_URL="sqlite+aiosqlite:///:memory:" SECRET_KEY="ci-test-secret-key-for-schematic-32-chars-long" pytest -q` |
| Initial JS Bundle (gzip) | `214.60 kB` gzip (`index` `61.51` + `react-vendor` `83.18` + `gsap` `44.51` + `clerk-auth` `24.96` + `rolldown-runtime` `0.44`) | **Passes `< 300 kB` target** (`-85.40 kB` headroom; down from `559.78 kB` gzip). `TemplateGallery`, `Login`/`Register`/`Dashboard`, `PostLoginScene`, and `World` lazy-loaded | `cd frontend && npx vite build && grep modulepreload dist/index.html` |
| `three-core` & `r3f-ecosystem` Chunks (gzip) | `three-core` `184.45 kB` gzip + `r3f-ecosystem` `131.11 kB` gzip | **Deferred (not in initial `<link rel="modulepreload">` set)** under Rolldown `codeSplitting.groups` | `cd frontend && npx vite build && grep modulepreload dist/index.html` |
| Mid-Tier FPS (`min / median / max`) | `0.7 / 4.5 / 23.4 fps` across `0%..100%` scroll stops (`1280×720`) | **Non-representative: headless SwiftShader** CPU renderer (below `60 fps` median hardware target; hardware GPU measurement unverified) | Set `window.__SCHEMATIC_ENABLE_FPS_DEBUG__ = true` on `mid` tier in Playwright `vite preview` at `1280×720` |

---

## How to Clone and Run

1. Clone repository
   ```bash
   git clone https://github.com/AkshatKardak/Schematic.git
   cd Schematic
   ```

2. Backend setup
   ```bash
   cd backend
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env
   ```

3. Database setup
   ```bash
   alembic upgrade head
   ```

4. Start backend server
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

5. Frontend setup (Node >= 22)
   ```bash
   cd ../frontend
   npm ci
   npm run dev
   ```
   Alternatively, boot PostgreSQL 16, backend, and frontend together with Docker Compose:
   ```bash
   cp .env.docker.example .env
   docker compose up --build
   ```

6. Run tests
   ```bash
   cd backend && TEST_DATABASE_URL="sqlite+aiosqlite:///:memory:" SECRET_KEY="ci-test-secret-key-for-schematic-32-chars-long" pytest -q
   cd ../frontend && npx tsc -b && npx vitest run && npm run lint && npm run test:e2e
   ```

---

<div align="center">

### Living 3D Architecture Maps and Failure Diagnostics

**[Explore Repository](https://github.com/AkshatKardak/Schematic)** · **[Report Issues](https://github.com/AkshatKardak/Schematic/issues)**

Architected and engineered with dedication by [Akshat Kardak](https://github.com/AkshatKardak) · Released under the [MIT License](LICENSE)

</div>
