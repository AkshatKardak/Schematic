# Schematic

> **Production Platform for Living 3D System Blueprints, ML Architecture Intelligence & Real-Time Chaos Simulation.**

Schematic transforms complex software architectures, cloud infrastructures, microservice meshes, and distributed pipelines into interactive, living 3D blueprints.

---

## 🎯 The Problem: Why Architecture Diagrams Die

Architecture diagrams should explain how systems work. Instead, they usually rot.

1. **Static 2D Diagrams Become Obsolete Fast**  
   Engineers draw architecture in Miro, Lucidchart, or PNGs. Within weeks of shipping code, the diagram is out of date because it has zero connection to the real system. Nobody trusts old diagrams.

2. **Flat Boxes and Arrows Are Hard to Understand**  
   When an engineer presents a 2D diagram with 50 boxes and crossing arrows to product managers, clients, or new hires, people get overwhelmed. You cannot see the flow of data, the sequence of operations, or the physical depth of the system.

3. **You Cannot Test or Simulate Failure**  
   A flat picture cannot tell you what happens when traffic spikes 10x, when an API gateway latency climbs to 2,000ms, or when a worker node crashes. Teams only discover single points of failure after an outage happens in production.

### How Schematic Solves This
Schematic replaces static pictures with **interactive, living 3D blueprints**:
- **See the Flow in 3D**: Fly through your architecture with orbital controls, animated signal packets, and clear sequential stages.
- **Simulate Real-World Chaos**: Drag sliders to surge traffic ($100 \to 10{,}000\text{ req/sec}$), inject network latency, and kill nodes to watch circuit breakers and queues react live.
- **Machine Learning Architecture Radar**: Automatically detect Single Points of Failure (SPOFs), throughput bottlenecks, and security boundary leaks before deploying.
- **Conversational 3D Copilot**: Ask questions in plain English (*"Where are the single points of failure?"*) and the 3D camera highlights the vulnerable nodes and explains how to fix them.

---

## 🌟 Key Features

### 1. 🛡️ ML Architecture Intelligence & Security Radar
- **Trained Failure-Critical Node Classifier**: A Gradient-Boosted Decision Tree (GBDT via `scikit-learn`) trained on architecture topology graphs predicts failure-critical single points of failure. Operates on 8 topological features (`in_degree`, `out_degree`, `betweenness`, `pagerank`, `redundancy`, `is_public`, `has_auth`, `blast_radius_pct`), achieving **92.8% precision, 96.9% recall, 94.8% F1, and 97.0% deployed accuracy** on held-out test architectures (artifact stored in `backend/app/ml/models/failure_critical_model.joblib`). Ground-truth labels are derived from dynamic failure propagation simulations measuring downstream unreachable blast radius and critical-path throughput loss upon node removal, incorporating multi-replica failover physics. At serve time, the inference path reuses the continuous Brandes betweenness and PageRank algorithms directly from `graph_intelligence.py` so that serving feature distributions match training feature distributions identically.

- **PageRank & Criticality Scoring**: Calculates which nodes form the critical backbone of your system using power-iteration graph centrality.
- **Single Point of Failure (SPOF) Detection**: Identifies cut-vertices (articulation points) where a single node failure halts downstream operations.
- **Bottleneck & Choke Point Analysis**: Pinpoints services with high fan-in/fan-out ratios that will degrade under load.
- **Security Trust Boundary Auditing**: Flags unauthenticated public entry points, unencrypted data conduits, and direct public-to-database connections.
- **Automated AI Remediation**: Generates concrete architectural improvements (e.g. replica placement, Redis caching layers, API gateway isolation).

#### How the Model is Evaluated
The failure-critical node classifier is evaluated on held-out test graphs sampled across all 8 supported topologies (linear pipeline, hub-and-spoke, warehouse grid, branching, event mesh, CQRS, microservices DAG, and serverless edge). Ground-truth labels are derived through dynamic failure propagation simulation coupled with distributed replica failover physics: for single-instance nodes (`redundancy <= 1`), node removal measures raw downstream reachability loss and path disruption; for clustered services (`redundancy > 1`), failover replicas preserve network connectivity and absorb impact with fractional throughput degradation (`raw_throughput_loss / redundancy`). A node is deemed failure-critical if effective downstream unreachable fraction reaches $\ge 25\%$ or throughput loss reaches $\ge 35\%$.

Because the serving engine computes continuous Brandes betweenness identically to the training pipeline, the model achieves the exact same metrics in production deployment as during training evaluation. On an independent held-out split of 567 test nodes (from 2,835 sampled components), the model delivers:
- **Deployed Accuracy**: 97.00% (matches held-out evaluation accuracy)
- **Training Evaluation Accuracy**: 97.00%
- **Precision**: 92.77%
- **Recall**: 96.86%
- **F1 Score**: 94.77%
- **Confusion Matrix**: True Negatives: 396, False Positives: 12, False Negatives: 5, True Positives: 154

### 2. ✦ Conversational 3D Architecture Copilot
- Natural language query assistant integrated into the 3D canvas.
- Ask questions like *"Where are the bottlenecks?"* or *"What happens if this node drops?"*.
- Real-time 3D node highlighting and camera focus for affected services.

### 3. ⚡ Interactive Chaos & Traffic Simulation Deck
- **Traffic Surge ($100 \to 10{,}000\text{ req/s}$)**: Visualizes accelerated packet flow and particle density across 3D conduits.
- **Latency Injection ($0 \to 2{,}500\text{ms}$)**: Tests system resilience under degraded network conditions.
- **Node Outage Switch**: Simulates ingress or worker crashes to test failover behavior.
- **Live Telemetry Gauges**: Real-time readouts for $p99$ latency, error rates, circuit breaker states (`CLOSED`, `HALF-OPEN`, `TRIPPED`), and Dead-Letter Queue (DLQ) backpressure.

### 4. 🗂 8 Parametric Flow Topologies
Every topology is calculated mathematically as a 3D spatial curve:
1. **Linear Pipeline**: Sequential ingestion, ETL pipelines, and checkout flows.
2. **Hub & Spoke**: Central event brokers, API gateways, and satellite microservices.
3. **Warehouse Spatial Grid**: Zone-to-zone logistics, physical asset movement, and fulfillment floors.
4. **Branching Flow**: Conditional decision branching, risk evaluations, and failovers.
5. **Event-Driven Mesh**: Pub/Sub topic partitions, decoupled subscriber workers, and dead-letter queues.
6. **CQRS & Event Sourcing**: Segregated command writes, event journals, and read model projections.
7. **Microservices DAG**: Directed acyclic graphs with ingress gateways, service meshes, and database clusters.
8. **Serverless Edge & KV**: Worldwide CDN Anycast edge nodes routing to low-latency serverless workers and origin stores.

### 5. ⏳ Time-Travel Versioning & Collaboration
- **Immutable Snapshots**: Automatic versioning on publish and non-destructive rollbacks.
- **Real-Time Collaboration**: Multi-user live cursor tracking and presence over WebSockets.
- **Docs-as-Code**: Import and export architecture specifications in Markdown and YAML.

---

## 🗺️ Status & Roadmap

| Capability / Feature | Status | Implementation Details |
|---|---|---|
| **Authentication & RBAC** | ✅ Shipped | Fast JWT authentication, password hashing with bcrypt, IDOR protection across projects/scenes |
| **Scene & Project CRUD** | ✅ Shipped | Async SQLAlchemy 2.0 with Postgres & SQLite support; local disk asset storage (with S3/MinIO as an optional backend via config) & magic-byte validation |
| **Multi-Provider AI Pipeline** | ✅ Shipped | Deterministic fallback cascade (Gemini + Groq → Template); real parsers for OpenAPI, Docker Compose, SQL DDL, and Mermaid; prompt-injection delimiters & strict Pydantic validation |
| **Semantic Canvas & Entity Graph** | ✅ Shipped | Rich graph AST (nodes, edges, provenance, requirements, risks, decisions, scenarios) bridged to backend `Scene.config_json` |
| **Resilience & Accessibility Simulation** | ✅ Shipped | 12 deterministic technical & a11y conditions (network, offline, DB failure, third-party, keyboard, screen-reader, reduced-motion); structured timeline transcripts & recommendations |
| **Architecture Health & Risk Radar** | ✅ Shipped | Deterministic evaluation of graph topology (circular dependency cycles, SPOF terminal services, unauthenticated DB ingress, unassigned owners, unmapped requirements) |
| **Observability & Metrics** | ✅ Shipped | Prometheus instrumentation (`/metrics` endpoint: request duration, AI latency & fallback rate, active WebSockets) + OpenTelemetry tracing |
| **Background Task Queue** | ✅ Shipped | Async `arq` job queue with Redis for decoupled AI scene generation |
| **Dark Blueprint CAD Design System** | ✅ Shipped | 6 semantic tokens (`--blueprint-ink`, `--blueprint-paper`, `--chalk-line`, `--graphite-text`, `--brass-accent`, `--signal-cyan`), zero purple aesthetic, zero arbitrary blurs |
| **Testing & CI Verification** | ✅ Shipped | 112 backend pytest tests (63% unfiltered coverage across all modules; 71.4% core API coverage with .coveragerc exclusions), 86 Vitest unit tests, Playwright smoke tests, GitHub Actions CI with Postgres 16 container & Alembic migrations |
| **Real-Time Collaboration** | ✅ Shipped | WebSocket server-side token identity derivation, scene ownership auth, channel broadcasting, and heartbeat connection pruning |
| **Distributed Telemetry Backends** | 🔄 In Progress | OTLP exporter endpoints for Jaeger / Grafana Tempo |
| **Bidirectional Git Branching** | 📋 Planned | Native GitHub / GitLab branch sync and visual architecture pull request diffing |
| **Automated IaC Code Generation** | 📋 Planned | One-click export of 3D blueprint architectures to Terraform, OpenTofu, and Pulumi definitions |

---

## ⚠️ Known Limitations

- **WebSocket Collaboration**: Real-time collaboration operates via WebSocket presence channels with room broadcasting and last-write-wins at the stage snapshot level. It does not yet employ Conflict-free Replicated Data Types (CRDTs) like Yjs or Automerge for concurrent sub-node property editing convergence.
- **Trace Replay Simulation**: System trace replay is a client-side deterministic visual simulation modeling latency, traffic surging, and node outages. It is not an active collector or ingester for live production OpenTelemetry/Jaeger traces.
- **Asset Storage & Multi-Instance Scaling**: Assets are validated via magic bytes and streamed to local persistent disk storage (`UPLOAD_DIR`). Operating Schematic across multiple load-balanced worker instances requires mounting a shared distributed file system or configuring an S3-compatible object store.

---

## 🏛️ Architecture Overview

### 1. Multi-Provider AI Pipeline Abstraction
Schematic uses a resilient multi-tier pipeline to guarantee that architecture generation never returns a blank screen or fabricated hallucination:
- **Supported LLM Providers**: Exactly two LLM providers are supported: Gemini (primary) and Groq (fallback).
- **Deterministic Parsers**: For structured inputs (OpenAPI specs, Docker Compose YAML, SQL DDL schemas, Mermaid text), dedicated deterministic parsers construct the precise node and edge topology without invoking an LLM.
- **LLM Enrichment & Synthesis**: For natural-language descriptions or semantic labeling, requests route to `GeminiProvider` using JSON schema mode, input sanitation wrappers, and exponential retry backoff.
- **Automatic Fallback Routing**: When Gemini encounters rate-limiting (429) or timeouts, the request automatically falls back to `GroqProvider`, and ultimately to `TemplateProvider`. Every API response explicitly sets `used_fallback: bool` and `fallback_reason: str` so the user knows exactly how the output was generated.

### 2. Canonical Domain Model & Backend Bridge
- **Frontend Rich Entity Graph**: The frontend owns the semantic graph (`SystemModel`), containing nodes with explicit physical coordinates, directed edges, provenance metadata (origin, confidence, timestamps), architecture decision records (ADRs), functional/non-functional requirements, and chaos scenarios.
- **Backend Persistence Bridge**: The backend persists this domain graph canonically inside `Scene.config_json` (under `system_model`), while maintaining relational database entities (`Project`, `Scene`, `Stage`, `SceneVersion`) for fast querying, version diffing, and access control. Lossless bidirectional adapters (`systemModelToSceneConfig` and `sceneToSystemModel`) synchronize state between the two layers.

---

## 📂 Project Folder Structure

```
product/
├── .github/
│   └── workflows/
│       └── ci.yml                 # Automated testing & build CI pipeline
├── backend/
│   ├── alembic/
│   │   └── versions/              # Database schema migrations (0001 - 0005)
│   ├── app/
│   │   ├── api/                   # Clean modular REST API routers
│   │   │   ├── router.py          # Central API router aggregator
│   │   │   ├── ai.py              # AI generation, ML audit & 3D Copilot
│   │   │   ├── analytics.py       # Viewer drop-off & feedback metrics
│   │   │   ├── assets.py          # Local disk asset storage & uploads
│   │   │   ├── auth.py            # JWT authentication & profile
│   │   │   ├── collaboration.py   # WebSockets real-time presence & cursors
│   │   │   ├── export.py          # Architecture spec export (JSON/MD)
│   │   │   ├── markdown_import.py # Markdown/YAML Docs-as-Code compiler
│   │   │   ├── projects.py        # Project workspace CRUD
│   │   │   ├── public.py          # Public unauthenticated 3D viewer
│   │   │   ├── scenes.py          # 3D scene management & health scores
│   │   │   ├── simulations.py     # Deterministic simulation runs
│   │   │   ├── stages.py          # Stage ordering & node configs
│   │   │   └── versions.py        # Version timeline & rollback endpoints
│   │   ├── core/                  # Config, auth dependencies & rate limiting
│   │   ├── db/                    # Async SQLAlchemy session manager
│   │   ├── ml/                    # Dedicated Machine Learning & Intelligence
│   │   │   ├── models/            # Trained failure_critical_model.joblib & metadata
│   │   │   ├── classifier.py      # ML inference engine for node criticality
│   │   │   ├── train_failure_critical_model.py # ML training pipeline
│   │   │   ├── __init__.py        # High-level architecture analysis API
│   │   │   ├── graph_intelligence.py # PageRank, SPOF, cycles, security audit
│   │   │   ├── anomaly_detector.py   # Multivariate Z-score anomaly scoring
│   │   │   └── recommendation_engine.py # Actionable remediation planner
│   │   ├── models/                # SQLAlchemy ORM database models
│   │   ├── schemas/               # Pydantic validation schemas
│   │   ├── services/              # Business logic & AI multi-provider pipeline
│   │   ├── tasks/                 # Arq async background task queue & worker
│   │   └── main.py                # FastAPI entrypoint, Prometheus metrics & static mounts
│   ├── tests/                     # 112 Pytest tests (63% unfiltered coverage across all modules; 71.4% with .coveragerc)
│   └── requirements.txt           # Python backend dependencies
└── frontend/
    ├── src/
    │   ├── components/            # UI components & 3D canvases
    │   │   ├── AICopilotDrawer.tsx # 3D Architecture Copilot & ML Radar
    │   │   ├── ChaosControlDeck.tsx# Interactive traffic & failure deck
    │   │   ├── SchematicEngine.tsx # Three.js canvas & story engine
    │   │   ├── EngineHUD.tsx      # Interactive story chapter HUD
    │   │   ├── TemplatePreview.tsx# 3D thumbnail previews for all 8 topologies
    │   │   ├── TemplatesSection.tsx# Interactive topology showcase
    │   │   └── ...                # Modals, drawers, and layouts
    │   ├── pages/                 # Route pages
    │   │   ├── Dashboard.tsx      # Project overview & workspace manager
    │   │   ├── SceneBuilder.tsx   # Dark blueprint CAD 3D studio
    │   │   ├── Landing.tsx        # Homepage & 3D vector explainer
    │   │   ├── SimulationLabPage.tsx # Chaos & resilience lab
    │   │   ├── AnalyticsDashboard.tsx # Funnel drop-off & feedback
    │   │   ├── Templates.tsx      # Complete topology browser
    │   │   └── Viewer.tsx         # Public interactive 3D viewer
    │   ├── hooks/                 # Custom React hooks (collaboration, animations)
    │   ├── lib/                   # API client, sound engine, and types
    │   ├── stores/                # Zustand stores (authStore, sceneStore)
    │   └── styles/                # CAD design tokens & CSS animations
    ├── package.json               # Node.js dependencies
    └── vite.config.ts             # Vite build configuration
```

---

## 🛠 Tech Stack

### Frontend
- **Framework**: React 19, Vite, TypeScript
- **3D & Canvas**: React Three Fiber (R3F), `@react-three/drei`, Three.js
- **Animation**: GSAP, ScrollTrigger (GSAP + R3F motion stack)
- **Styling**: Tailwind CSS (Custom Dark Blueprint Theme)
- **State Management**: Zustand, TanStack React Query v5
- **Icons**: Lucide React

### Backend
- **Framework**: FastAPI (Python 3.12) — fully asynchronous
- **Database**: PostgreSQL (Local / Neon Serverless) + Asyncpg + SQLAlchemy ORM
- **Migrations**: Alembic
- **Machine Learning**: Gradient-Boosted Decision Trees (`scikit-learn`, `joblib`) for failure-critical node prediction + Graph Intelligence Algorithms (PageRank, Articulation Points, Brandes' Betweenness, Tarjan's SCCs)
- **Security**: OAuth2 Password Bearer JWT + IDOR verification
- **Observability**: Prometheus metrics (`/metrics`) + OpenTelemetry tracing
- **Queue**: Async `arq` worker queue backed by Redis (optional, with in-process memory fallback)

---

## 🚀 Getting Started

### ⚡ One-Command Docker Quickstart (Recommended)

Schematic provides a one-command local startup via Docker Compose. This boots the PostgreSQL 16 database, runs Alembic migrations automatically, starts the FastAPI backend, and serves the React 19 frontend:

```bash
# Start all services (PostgreSQL, FastAPI Backend, React Frontend)
docker compose up --build
```

Once initialized:
- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:8000](http://localhost:8000)
- **API Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **PostgreSQL**: `localhost:5432` (`postgres` / `postgrespassword` / `schematic`)

To run in detached background mode:
```bash
docker compose up -d
```

To shut down the stack:
```bash
docker compose down
```

---

### Local Development Setup (Without Docker)

### 1. Backend Setup

> **Supported Python Version**: Python 3.11+ (Python 3.11 or 3.12 recommended).
> **Redis is OPTIONAL**: Schematic automatically falls back to in-process memory queues if Redis is not running locally.

#### Option A: One-Command Automated Setup

Run the automated script from the repository root:
- **Windows (PowerShell)**: `.\scripts\setup.ps1`
- **macOS / Linux**: `chmod +x ./scripts/setup.sh && ./scripts/setup.sh`

#### Option B: Windows (PowerShell) Manual Setup

Run all commands from the **`backend`** directory:

```powershell
cd backend

# 1. Create a dedicated virtual environment named 'venv'
python -m venv venv

# 2. Allow script execution in current PowerShell process (if activation is blocked)
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass

# 3. Activate the virtual environment (prompt must display '(venv)')
.\venv\Scripts\Activate.ps1

# 4. Upgrade pip and install all project dependencies inside the venv
python -m pip install --upgrade pip
pip install -r requirements.txt

# 5. Configure environment variables (defaults connect to local Postgres on localhost:5432)
Copy-Item .env.example .env

# 6. Apply database migrations
alembic upgrade head

# 7. Start the API server using python -m uvicorn (guarantees venv uvicorn is used)
python -m uvicorn app.main:app --port 8000 --reload
```

> [!IMPORTANT]
> **Key Windows Guidelines**:
> - Your terminal prompt **must show `(venv)`**.
> - Always run uvicorn from **inside `backend/`** with the module path **`app.main:app`** (never `main:app`, never from the repository root).
> - Always run **`python -m uvicorn app.main:app ...`** to guarantee the venv's Python runtime and installed dependencies are used, rather than an unconfigured system Python uvicorn.

#### Option C: macOS / Linux (Bash) Manual Setup

```bash
cd backend

# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate

# Upgrade pip and install dependencies
python3 -m pip install --upgrade pip
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env

# Run database migrations
alembic upgrade head

# Start API server
python3 -m uvicorn app.main:app --port 8000 --reload
```

- **API Root**: [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Interactive Swagger Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Prometheus Metrics**: [http://127.0.0.1:8000/metrics](http://127.0.0.1:8000/metrics)

#### 🔧 Troubleshooting

- **`ModuleNotFoundError: No module named 'slowapi'` (or any other package)**:
  This error occurs when `uvicorn` resolves to your system/global Python (e.g. `C:\Users\...\Python311\Scripts\uvicorn.exe`) where dependencies were not installed.
  1. Ensure your virtual environment is active (prompt starts with `(venv)`). If not, run `.\venv\Scripts\Activate.ps1`.
  2. Verify dependencies are installed: `pip install -r requirements.txt`.
  3. Start the server using **`python -m uvicorn app.main:app --port 8000 --reload`**.
- **`.\venv\Scripts\Activate.ps1 cannot be loaded because running scripts is disabled`**:
  PowerShell execution policy blocks local script execution by default. Run:
  ```powershell
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  .\venv\Scripts\Activate.ps1
  ```
- **`Could not import module 'main'`**:
  You ran uvicorn with `main:app` instead of `app.main:app`, or ran from the repository root instead of `backend/`. Ensure you are inside `backend/` and run `python -m uvicorn app.main:app --port 8000`.

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

- **App URL**: [http://localhost:5173](http://localhost:5173)

### 3. Run Tests

#### Backend Test Suite
Install developer and test dependencies:
```bash
cd backend
pip install -r requirements-dev.txt
```

Run tests with `pytest`:
- **Windows (PowerShell)**:
  ```powershell
  cd backend
  .\venv\Scripts\python.exe -m pytest -v
  ```
- **macOS / Linux (Bash)**:
  ```bash
  cd backend
  python3 -m pytest -v
  ```

Run with coverage enforcement:
```bash
python -m pytest -v --cov=app --cov-fail-under=70
```

> [!NOTE]
> The backend CI enforces a strict 70% coverage gate (`--cov-fail-under=70` configured via `.coveragerc`), achieving **71.4%** coverage across core API and domain modules. An unfiltered run across every module in the repository without exclusions produces **63%** coverage.

#### Frontend Test Suite
```bash
# Frontend unit & component tests (Vitest)
cd frontend
npm test

# Frontend typecheck & production build (tsc -b + vite build)
cd frontend
npm run build

# Playwright E2E smoke tests
cd frontend
npm run test:e2e
```

---

## 👤 Author & Credits

Created and maintained with ❤️ by **Akshat Kardak**.

---

## 📄 License

MIT License.
