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
- **PageRank & Criticality Scoring**: Calculates which nodes form the critical backbone of your system using power-iteration graph centrality.
- **Single Point of Failure (SPOF) Detection**: Identifies cut-vertices (articulation points) where a single node failure halts downstream operations.
- **Bottleneck & Choke Point Analysis**: Pinpoints services with high fan-in/fan-out ratios that will degrade under load.
- **Security Trust Boundary Auditing**: Flags unauthenticated public entry points, unencrypted data conduits, and direct public-to-database connections.
- **Automated AI Remediation**: Generates concrete architectural improvements (e.g. replica placement, Redis caching layers, API gateway isolation).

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
│   │   │   ├── plugins.py         # Studio plugin extensions
│   │   │   ├── projects.py        # Project workspace CRUD
│   │   │   ├── public.py          # Public unauthenticated 3D viewer
│   │   │   ├── scenes.py          # 3D scene management & health scores
│   │   │   ├── simulations.py     # Deterministic simulation runs
│   │   │   ├── stages.py          # Stage ordering & node configs
│   │   │   └── versions.py        # Version timeline & rollback endpoints
│   │   ├── core/                  # Config, auth dependencies & rate limiting
│   │   ├── db/                    # Async SQLAlchemy session manager
│   │   ├── ml/                    # Dedicated Machine Learning & Intelligence
│   │   │   ├── __init__.py        # High-level architecture analysis API
│   │   │   ├── graph_intelligence.py # PageRank, SPOF, cycles, security audit
│   │   │   ├── anomaly_detector.py   # Multivariate Z-score anomaly scoring
│   │   │   └── recommendation_engine.py # Actionable remediation planner
│   │   ├── models/                # SQLAlchemy ORM database models
│   │   ├── schemas/               # Pydantic validation schemas
│   │   ├── services/              # Business logic & AI generation
│   │   └── main.py                # FastAPI entrypoint & static mounts
│   ├── tests/                     # 31 Pytest test suites (100% pass)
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
- **Framework**: React 18, Vite, TypeScript
- **3D & Canvas**: React Three Fiber (R3F), `@react-three/drei`, Three.js
- **Animation**: GSAP, ScrollTrigger
- **Styling**: Tailwind CSS (Custom Dark Blueprint Theme)
- **State Management**: Zustand, TanStack React Query v5
- **Icons**: Lucide React

### Backend
- **Framework**: FastAPI (Python 3.14 / 3.11+) — fully asynchronous
- **Database**: PostgreSQL (Neon Serverless DB) + Asyncpg + SQLAlchemy ORM
- **Migrations**: Alembic
- **Machine Learning**: Graph Intelligence Algorithms (PageRank, Articulation Points, Brandes' Betweenness, Tarjan's SCCs)
- **Security**: OAuth2 Password Bearer JWT + IDOR verification

---

## 🚀 Getting Started

### 1. Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1   # Windows
# source .venv/bin/activate     # Linux / macOS

# Install dependencies
pip install -r requirements.txt

# Run migrations
alembic upgrade head

# Start API server
uvicorn app.main:app --reload --port 8000
```

- **API Root**: [http://127.0.0.1:8000](http://127.0.0.1:8000)
- **Interactive Swagger Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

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

```bash
# Backend test suite (31 tests)
cd backend
python -m pytest -v

# Frontend typecheck & production build
cd frontend
npm run build
```

---

## 👤 Author & Credits

Created and maintained with ❤️ by **Akshat Kardak**.

---

## 📄 License

MIT License.
