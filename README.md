<p align="center">
  <img src="frontend/public/Navbar.png" alt="Schematic Navigation Header" width="100%" />
</p>

# Schematic

Interactive 3D living system blueprints, real-time chaos engineering simulation, and ML-powered architecture radar.

<p align="center">
  <a href="#problem-statement">Problem Statement</a> ·
  <a href="#solution">Solution</a> ·
  <a href="#core-features">Core Features</a> ·
  <a href="#unique-features">Unique Features</a> ·
  <a href="#system-architecture-and-folder-structure">System Architecture and Folder Structure</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#tech-stack">Tech Stack</a> ·
  <a href="#how-to-clone-and-run">How to Clone and Run</a> ·
  <a href="#author--credits">Author & Credits</a>
</p>

---

## Problem Statement

Architecture diagrams should explain how complex distributed systems work. In practice, static architecture documentation consistently breaks down:

1. **Static 2D Diagrams Decay Quickly**: Software teams draw architectures in tools like Miro, Lucidchart, or static PNG exports. Within weeks of shipping changes, diagrams fall out of sync with deployed services, creating untrusted and obsolete documentation.
2. **Flat Boxes and Crossing Arrows Obscure Real System Physics**: Flat 2D diagrams fail to communicate data flow, concurrency, network protocols, latency, and spatial hierarchy. Technical leads struggle to convey system mechanics to stakeholders and new team members.
3. **Inability to Simulate Failure and Stress Conditions**: Flat pictures cannot reveal how an architecture behaves under a 10x traffic surge, elevated network jitter, or sudden container outage. Single points of failure (SPOFs) and cascading bottlenecks are typically discovered during production incidents rather than design reviews.

---

## Solution

Schematic replaces decaying diagrams with **interactive, living 3D blueprints** coupled with real-time chaos simulation and topological machine learning:

- **Orbital 3D CAD Visualization**: Inspect complex software topologies with orbital camera controls, protocol-colored curved conduits, and animated instanced packet streams.
- **Real-Time Chaos Simulation**: Dial traffic from $100 \to 10{,}000\text{ req/sec}$, inject network latency ($0 \to 2{,}500\text{ms}$), and trigger service outages to observe circuit breakers and dead-letter queues in real time.
- **Machine Learning Architecture Radar**: Automatically detect Single Points of Failure, throughput choke points, and trust boundary violations before deploying code.
- **Conversational 3D Copilot**: Query your architecture in natural language (*"Where are the single points of failure?"*); the 3D viewport smoothly targets and highlights vulnerable services.
- **Multi-Provider AI Generation Pipeline**: Synthesize complete production-grade architectures from natural language prompts, OpenAPI specs, Docker Compose files, SQL DDL schemas, or Mermaid graphs with automated fallback resilience.

---

## Core Features

- **8 Parametric 3D Topologies**: Mathematically generates 3D spatial curves for Linear Pipelines, Hub & Spoke clusters, Warehouse Grids, Branching Flows, Event-Driven Meshes, CQRS & Event Sourcing, Microservices DAGs, and Serverless Edge networks.
- **Trained Failure-Critical Node Classifier**: A Gradient-Boosted Decision Tree (GBDT via `scikit-learn`) trained on simulated architecture topology graphs matches the simulator's failure-critical node labels with **97.0% accuracy, 94.8% F1, 92.8% precision, and 96.9% recall** on held-out simulated graphs (these metrics measure agreement with the simulator rather than validation against production incidents). Ground-truth labels are derived from dynamic failure propagation simulations measuring downstream unreachable blast radius and critical-path throughput loss upon node removal.
- **Continuous Serving Parity**: At inference time, the serving pipeline computes continuous Brandes betweenness and PageRank centrality identically to the training pipeline using shared algorithms from `graph_intelligence.py`, eliminating feature skew between training and production.
- **Interactive Chaos & Telemetry Deck**: Features real-time readouts for $p99$ latency, error rate percentages, circuit breaker states (`CLOSED`, `HALF-OPEN`, `TRIPPED`), and Dead-Letter Queue (DLQ) backpressure.
- **Conversational 3D Architecture Copilot**: Integrates natural language querying with spatial node targeting, providing root-cause explanations and concrete remediation advice.
- **Real-Time Multi-User Collaboration**: WebSocket-based presence channels with server-side identity derivation, cursor tracking, and heartbeat connection pruning.
- **Docs-as-Code Synchronization**: Lossless bidirectional AST synchronization between YAML/Markdown specifications and backend canonical scene representations.
- **Time-Travel Snapshots & Versioning**: Automatic immutable version snapshots upon publishing with one-click non-destructive rollbacks.
- **One-Command Containerized Deployment**: Multi-stage Dockerfiles and Docker Compose configuration for one-command startup of PostgreSQL 16, FastAPI backend, and React 19 frontend.

---

## Unique Features

- **Continuous Brandes Centrality Serving Parity**: Inference features match training features identically using shared continuous graph centrality calculations rather than coarse binary heuristics.
- **Physics-Driven Blast Radius Ground Truth**: Training labels are established via dynamic failure propagation simulations and multi-replica failover physics ($redundancy > 1$), not hardcoded feature thresholds.
- **Multi-Tier AI Provider Resilience Cascade**: Structured requests execute through deterministic schema parsers, followed by Gemini (`gemini-3.6-flash`), with automated fallback to Groq (`llama-3.3-70b-versatile`), and deterministic template synthesis if external APIs are unavailable.
- **Strict Key Redaction & Transport Security**: Automatic regex redaction masks API keys and tokens across URLs, headers, and logs, while silencing transport-level HTTP request logs.
- **Cinematic 3D CAD Motion Choreography**: Coordinated animations including entrance stagger (70ms index offset, cubic-out easing), multi-axis wireframe cage rotation, active node emissive breathing with signal-cyan torus pulses, simulated failure jitter and flicker, quadratic Bezier curved conduits, and comet-tail packet instancing.
- **Safe WebSocket Lifecycle Handshake**: Rejection checks prevent unhandled disconnect exceptions (`1006`), ensuring clean connection cleanup across rapid reconnects.

---

## System Architecture and Folder Structure

Schematic utilizes a decoupled full-stack architecture designed for high-performance 3D rendering and distributed graph intelligence. The frontend is built on React 19, TypeScript, Vite, React Three Fiber (Three.js r185), and Tailwind CSS. The backend is an asynchronous FastAPI service utilizing SQLAlchemy 2.0, PostgreSQL 16, Alembic migrations, and scikit-learn for machine learning classification.

```text
product/
├── .github/
│   └── workflows/
│       └── ci.yml                 # GitHub Actions CI (frontend build/lint/test + backend pytest)
├── backend/
│   ├── alembic/                   # Database schema migrations
│   ├── app/
│   │   ├── api/                   # REST and WebSocket route controllers
│   │   │   ├── ai.py              # AI architecture generation & 3D Copilot
│   │   │   ├── collaboration.py   # WebSocket presence, cursors, and safe close
│   │   │   ├── projects.py        # Project workspace management
│   │   │   ├── scenes.py          # 3D scene management & health metrics
│   │   │   └── ...                # Auth, assets, export, simulations
│   │   ├── core/                  # Security, JWT, config, rate limiting
│   │   ├── ml/                    # Machine Learning & Graph Intelligence
│   │   │   ├── models/            # Trained failure_critical_model.joblib & metadata
│   │   │   ├── classifier.py      # Production ML inference engine
│   │   │   ├── graph_intelligence.py # Continuous Brandes betweenness & PageRank
│   │   │   └── train_failure_critical_model.py # Simulation-based training pipeline
│   │   ├── services/
│   │   │   └── ai/
│   │   │       ├── providers.py   # Gemini + Groq multi-provider cascade & redaction
│   │   │       └── parsers.py     # OpenAPI, Compose, DDL, and Mermaid parsers
│   │   └── main.py                # FastAPI entrypoint & Prometheus telemetry
│   ├── tests/                     # Backend test suite (119 pytest tests)
│   ├── Dockerfile                 # Multi-stage production backend container
│   └── requirements.txt           # Pinned Python package dependencies
├── frontend/
│   ├── public/                    # Static assets (Navbar.png, textures)
│   ├── src/
│   │   ├── components/
│   │   │   ├── studio/
│   │   │   │   ├── CanvasViewport.tsx # 3D CAD canvas with full motion choreography
│   │   │   │   ├── studio3DUtils.ts   # AABB bounding-box & camera auto-fit math
│   │   │   │   └── ViewControls.tsx   # CAD navigation cluster (Fit, Reset, Zoom)
│   │   │   ├── AICopilotDrawer.tsx    # Conversational 3D Copilot
│   │   │   └── ChaosControlDeck.tsx   # Interactive traffic & failure deck
│   │   ├── lib/                   # 3D layout engines & graph utilities
│   │   ├── pages/                 # SceneBuilder, Dashboard, Viewer
│   │   └── test/                  # Vitest test suite (93 unit & render tests)
│   ├── Dockerfile                 # Multi-stage production frontend container
│   ├── package.json               # Frontend dependencies & scripts
│   └── vite.config.ts             # Vite build configuration
└── docker-compose.yml             # Single-command stack orchestration
```

---

## Screenshots

### 1. Interactive 3D CAD Blueprint Canvas
![3D CAD Architecture Blueprint](screenshots/studio_blueprint.png)
*Interactive 3D viewport featuring protocol-colored quadratic Bezier conduits, animated packet streams, and dynamic grid floor.*

### 2. Conversational Architecture Copilot & Radar
![AI Architecture Copilot](screenshots/copilot_radar.png)
*Natural language query assistant highlighting single points of failure, throughput bottlenecks, and trust boundary leaks.*

### 3. Real-Time Chaos & Failure Simulation Deck
![Chaos Control Deck](screenshots/chaos_simulation.png)
*Traffic rate injection, network latency sliders, node outage switch, and live circuit breaker telemetry.*

### 4. 8 Parametric Topology Presets
![Topology Templates](screenshots/topology_templates.png)
*Parametric layout calculations for Event-Driven Meshes, CQRS pipelines, Serverless Edge networks, and Microservice DAGs.*

---

## Tech Stack

| Category | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, React Three Fiber (R3F v9), `@react-three/drei`, Three.js (r185), Tailwind CSS, Zustand, TanStack Query |
| **Backend** | FastAPI, Python 3.12, SQLAlchemy 2.0 (async), Alembic, Pydantic v2, PostgreSQL 16 (psycopg v3 / asyncpg) |
| **Machine Learning** | scikit-learn (Gradient-Boosted Decision Trees), NumPy, NetworkX graph centrality, Joblib |
| **AI Providers** | Google Generative Language REST API (`gemini-3.6-flash`), Groq API (`llama-3.3-70b-versatile`), Deterministic parsers |
| **Auth & Infra** | OAuth2 Password Bearer JWT, WebSockets, Docker, Docker Compose, Prometheus metrics, OpenTelemetry |

---

## How to Clone and Run

### ⚡ One-Command Docker Quickstart (Recommended)

Schematic boots with a single command via Docker Compose. This starts PostgreSQL 16, runs Alembic migrations, boots the FastAPI backend, and serves the React 19 frontend:

```bash
# Clone the repository
git clone https://github.com/AkshatKardak/Schematic.git
cd Schematic

# Launch complete stack
docker compose up --build
```

Once started:
- **Frontend Application**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **PostgreSQL**: `localhost:5432` (credentials: `postgres` / `postgrespassword` / `schematic`)

To stop the stack:
```bash
docker compose down
```

---

### Local Development Setup (Without Docker)

#### 1. Backend Setup

```bash
cd backend

# Create and activate Python virtual environment
python3 -m venv .venv
source .venv/bin/activate

# Upgrade pip and install dependencies
pip install --upgrade pip
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env

# Run database schema migrations
alembic upgrade head

# Start FastAPI development server
python3 -m uvicorn app.main:app --port 8000 --reload
```

#### 2. Frontend Setup

```bash
cd ../frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```

#### 3. Run Test Suites

```bash
# Run backend test suite (119 tests)
cd backend
source .venv/bin/activate
pytest -q

# Run backend linter (ruff)
ruff check app

# Run frontend tests, typecheck & build (93 tests)
cd ../frontend
npx tsc -b
npx vitest run
npx eslint src/components/studio src/lib src/test
```

---

<div align="center">

### Living 3D Blueprints for Resilient Software Systems

Architected and engineered with dedication by [Akshat Kardak](https://github.com/AkshatKardak) · Released under the [MIT License](LICENSE)

</div>
