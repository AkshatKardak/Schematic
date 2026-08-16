# Schematic

> **Production-Quality Platform for AI-Generated, Interactive, Versioned, Source-Backed System Schematics.**

Schematic is a production-grade workspace platform that transforms complex software architectures, cloud infrastructures, microservices meshes, API pipelines, and system workflows into interactive, versioned, source-backed 3D schematics.

---

## 🌟 Capabilities Overview

### 1. 🤖 AI-to-Schematic Generator & Multi-Source Synthesis
Generate complete system schematics from existing technical specifications or natural language prompts with 100% source traceability.

- **Multi-Source Inputs**: Natural Language, Markdown Specs, OpenAPI / Swagger 2.0 & 3.0, Mermaid Diagrams, Docker Compose, SQL DDL Schemas, and GitHub Repository URLs.
- **Source Traceability & Verification Flags**: Every node and connection is linked to exact source URIs, commit SHAs, line ranges, or highlighted as unverified AI assumptions.
- **Preview & Apply Engine**: Preview generated schematic trees and apply them non-destructively as new scenes, draft replacements, or appended stages.

---

### 2. ⏳ Time-Travel Versioning & Side-by-Side Visual Diffing
Track every evolution of your system architecture with complete confidence.

- **Immutable Version Snapshots**: Automatic versioning on publish and manual snapshot creation.
- **Side-by-Side Visual Diff Inspector**: Compare any two historical versions with detailed structural diffs (stages added/removed/modified, node/connection count deltas).
- **Non-Destructive Draft Restoration**: Restore any historical version snapshot as a new working draft without overwriting or deleting historical context.

---

### 3. ⚡ Interactive API & System Simulation Lab
Simulate and debug complex multi-step API flows, microservice communication, and database queries in a safe, deterministic execution environment.

- **Deterministic Execution Engine**: Step-by-step simulation without arbitrary code execution risks.
- **Playback Controls**: Play, pause, step forward, step backward, restart, and speed adjustment (0.5x, 1.0x, 2.0x, 4.0x).
- **Step Inspector**: Code view of request payloads, mock responses, HTTP headers, diagnostic execution logs, and error/retry branching.

---

### 4. 📊 Presentation Intelligence & Viewer Feedback
Gain actionable insights into how team members, stakeholders, and clients experience your system schematics.

- **Presentation Drop-Off Funnels**: Track viewer retention rates across every stage.
- **Automated AI Recommendations**: Recieve data-driven recommendations for stages needing clearer detail or structural adjustments.
- **Public Viewer Feedback Widget**: Embeddable feedback modal for public viewers to rate clarity and submit actionable feedback.

---

### 5. 🗂 Flow Template Topologies
- **Linear Pipeline**: API gateways, order-to-delivery, sequential data processing.
- **Hub & Spoke**: Central event brokers, authentication gateways, microservices.
- **Warehouse Grid**: Physical logistics, spatial asset movement, floor grids.
- **Branching Flow**: Conditional decision branching, retry logic, failover paths.

---

## 🛠 Tech Stack

### Frontend
- **Core**: React (Vite) + TypeScript
- **Styling**: Vanilla CSS + Tailwind CSS (Custom Dark Blueprint Theme)
- **3D & Animation**: React Three Fiber, drei, GSAP, ScrollTrigger
- **Icons**: Lucide React
- **State Management**: Zustand (`simulationStore`, `authStore`), React Query v5

### Backend
- **Framework**: FastAPI (Python 3.14 / 3.11+) — fully async (`async/await`)
- **Database**: PostgreSQL + Async SQLAlchemy ORM + Pydantic v2
- **Migrations**: Alembic
- **Object Storage**: MinIO (local dev) / S3-compatible managed storage
- **Authentication**: OAuth2 Password Bearer JWT + IDOR Security Verification

---

## 🚀 Quickstart & Docker Setup

### 1. Run via Docker Compose (Recommended)

```bash
docker compose up --build
```

#### Service URLs
- **Frontend**: [http://localhost:5173](http://localhost:5173)
- **Backend API**: [http://localhost:8000](http://localhost:8000)
- **Swagger API Docs**: [http://localhost:8000/docs](http://localhost:8000/docs)
- **MinIO Storage Console**: [http://localhost:9001](http://localhost:9001) (`minioadmin` / `minioadmin123`)

---

### 2. Run Tests

#### Backend Test Suite (Pytest)
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

#### Frontend Type Checking & Production Build
```bash
cd frontend
npx tsc -b
npm run build
```

---

## 📜 API Route Endpoints

| Group | Path | Description |
|---|---|---|
| **AI Generation** | `POST /api/v1/ai/generations` | Submit AI generation job |
| **AI Generation** | `GET /api/v1/ai/generations/{id}` | Poll generation job status |
| **AI Generation** | `POST /api/v1/ai/generations/{id}/apply` | Apply generated schematic |
| **Versions** | `GET /api/v1/scenes/{id}/versions` | List scene versions |
| **Versions** | `GET /api/v1/versions/compare` | Compare two versions |
| **Versions** | `POST /api/v1/versions/{id}/restore` | Restore version as draft |
| **Simulations** | `POST /api/v1/scenes/{id}/simulations` | Create/update simulation |
| **Simulations** | `POST /api/v1/simulations/{id}/run` | Execute simulation run |
| **Analytics** | `GET /api/v1/projects/{id}/analytics/overview` | Project analytics KPIs |
| **Analytics** | `GET /api/v1/projects/{id}/analytics/funnel` | Drop-off funnel stats |

---

## 📄 License

MIT License. Built by **Akshat Kardak**.
