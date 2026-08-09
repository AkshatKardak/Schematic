# Schematic

> **Turn your technical product workflow into a scroll-driven 3D explainer — in minutes, not weeks.**

Schematic is a full-stack platform that lets startups and technical teams transform hard-to-explain product workflows — data pipelines, hardware flows, order-fulfillment processes, energy systems — into animated, scroll-driven 3D explainers that can be embedded on a website or presented live. No video editor, no 3D artist, no developer required for every new update.

---

## The Problem

Most startup and B2B product websites default to static screenshots, bullet-point feature lists, or a single explainer video that's expensive to update. When the product **is** a process — data moving through a pipeline, packages moving through a warehouse, signals moving through hardware — text and screenshots fail to communicate the actual flow. Commissioning a custom animated explainer from an agency is slow and costly.

## The Solution

Schematic takes a structured description of a process (a sequence of stages, nodes, and connections) and renders it as a **3D animated scene** that plays out as the visitor scrolls. The result is a shareable, embeddable, presentable 3D explainer — generated from a template + config rather than hand-built by a motion designer each time — in the same visual language as high-end product pages (Stripe, Linear, Apple).

---

## Key Features

### 🗂 Flow Template Library
Four preset 3D topologies covering the majority of real-world use cases:

| Template | Best For |
|---|---|
| **Linear Pipeline** | Data pipelines, order-to-delivery flows, signal processing chains |
| **Hub-and-Spoke** | Central systems connecting to multiple services or devices |
| **Warehouse Grid** | Physical movement across a grid/floor layout (fulfillment, logistics) |
| **Branching Flow** | Conditional/decision-based flows, approval pipelines, routing logic |

### 🔧 Scene Builder
- Form-based stage editor (no freeform canvas complexity)
- Live 3D preview updates as you edit — what you see is exactly what your visitors see
- Add/reorder stages with name, description, icon, and color per stage
- Attach optional media (image / short clip) per stage

### 📜 Scroll-Driven Explainer Playback
- Camera moves through the 3D scene stage-by-stage as the visitor scrolls
- A "packet" object (faceted brass-colored solid) travels along connector paths
- Text panels fade in/out in sync with scroll position (GSAP ScrollTrigger)
- Fully deterministic — looks identical every time, perfect for product demos

### 🖥 Presentation Mode
- Full-screen, click/arrow-key-advanced walkthrough of the same scene
- Minimal chrome — stage counter only, designed for pitch meetings and live demos

### 📊 Analytics Dashboard
- View count, average scroll-completion rate, per-stage drop-off funnel
- Genuine signal for startups refining their pitch — not decorative charts

### 📝 Markdown-to-Scene Compiler
- Power users can define a scene via structured Markdown/YAML
- A small custom parser compiles stage list + metadata → validated scene JSON → R3F renderer
- Enables version-controlling an explainer alongside product documentation

### 🔗 Share & Embed
- One-click publish generates a shareable link + embeddable `<iframe>` snippet
- Unauthenticated public viewer — no login required for your audience

---

## Tech Stack

### Frontend
| Layer | Technology |
|---|---|
| Framework | React (Vite) + TypeScript |
| 3D Rendering | React Three Fiber + drei |
| Animation | GSAP + ScrollTrigger |
| Styling | Tailwind CSS (custom design tokens — blueprint-ink, blueprint-paper, brass, chalk-line) |
| State | Zustand (scene builder) + React Hook Form + Zod |
| Data Fetching | React Query |

### Backend
| Layer | Technology |
|---|---|
| API Framework | FastAPI (Python 3.11+) — fully async |
| Database | PostgreSQL (psycopg + SQLAlchemy async) |
| Object Storage | MinIO (local dev) / Cloudflare R2 / AWS S3 / Backblaze B2 |
| Auth | JWT (access + refresh token pair), passlib/bcrypt |
| Validation | Pydantic v2 (schemas strictly separated from ORM models) |
| Migrations | Alembic |
| Rate Limiting | slowapi (unauthenticated public endpoints) |

### DevOps & Infrastructure
| Layer | Technology |
|---|---|
| Local Stack | Docker + Docker Compose |
| Database Container | PostgreSQL 16 Alpine |
| Storage Container | MinIO (Object Storage + MinIO Client `mc` auto-initializer) |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (React)                        │
│  ┌───────────────┐  ┌────────────────┐  ┌─────────────────┐ │
│  │  Scene Builder │  │  Viewer/Player  │  │  Dashboard/Auth │ │
│  │  (form + R3F   │  │  (R3F + GSAP    │  │  (project mgmt, │ │
│  │  live preview) │  │  ScrollTrigger) │  │  analytics)     │ │
│  └───────┬────────┘  └────────┬────────┘  └────────┬────────┘ │
└──────────┼────────────────────┼────────────────────┼──────────┘
           │                    │                     │
           ▼                    ▼                     ▼
┌─────────────────────────────────────────────────────────────┐
│                      FastAPI Backend (/api/v1)               │
│  Auth Service · Projects/Scenes Service · Asset Upload · Analytics │
└──────────────┬──────────────────────┬──────────────┬────────┘
               ▼                      ▼              ▼
          PostgreSQL              PostgreSQL      MinIO / S3 / R2
         (users/auth)         (scenes/stages/    (icons, media)
                                 analytics)
```

---

## Installation & Setup

### Prerequisites

- **Docker** and **Docker Compose**
- Or **Node.js** v18+ and **Python** 3.11+ (for non-dockerized dev)

---

### 1. Full Stack via Docker Compose (Recommended)

Spins up the React Frontend, FastAPI Backend, PostgreSQL database, and MinIO Object Storage with an automated bucket initializer in one command:

```bash
docker compose up --build
```

#### Service URLs & Console Endpoints

| Service | Access URL | Credentials / Notes |
|---|---|---|
| **Frontend** | [http://localhost:5173](http://localhost:5173) | Vite Dev Server |
| **Backend API** | [http://localhost:8000](http://localhost:8000) | FastAPI Async Server |
| **Swagger API Docs** | [http://localhost:8000/docs](http://localhost:8000/docs) | Interactive OpenAPI Explorer |
| **MinIO Storage Console** | [http://localhost:9001](http://localhost:9001) | User: `minioadmin` \| Pass: `minioadmin123` |
| **MinIO S3 API Endpoint** | [http://localhost:9000](http://localhost:9000) | Bucket: `schematic-assets` |

To stop all services:
```bash
docker compose down
```

To stop and reset all persistent volumes (PostgreSQL data & MinIO storage):
```bash
docker compose down -v --remove-orphans
```

---

### 2. Local Storage Configuration (MinIO vs Managed S3)

MinIO is configured automatically for local Docker development.

#### Local Development Credentials (`.env.example`)
```env
AWS_ACCESS_KEY_ID=minioadmin
AWS_SECRET_ACCESS_KEY=minioadmin123
AWS_ENDPOINT_URL=http://minio:9000
AWS_PUBLIC_ENDPOINT_URL=http://localhost:9000
AWS_BUCKET_NAME=schematic-assets
AWS_REGION=us-east-1
AWS_EC2_METADATA_DISABLED=true
```

> **Production Storage Notice:**  
> MinIO is used strictly for local development. Production deployments can connect to any managed S3-compatible object storage provider (e.g. Cloudflare R2, Backblaze B2, AWS S3, DigitalOcean Spaces) simply by updating the environment variables (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL`, `AWS_BUCKET_NAME`, `AWS_REGION`). No code changes are required.

---

### 3. Manual Local Setup (Without Docker)

#### Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## API Overview

All authenticated endpoints are versioned under `/api/v1`. Public (unauthenticated) endpoints are under `/api/v1/public`.

| Group | Endpoints |
|---|---|
| **Auth** | `POST /auth/register` · `POST /auth/login` · `POST /auth/refresh` · `GET /auth/me` |
| **Projects** | `GET/POST /projects` · `GET/PATCH/DELETE /projects/{id}` |
| **Scenes** | `GET/POST /projects/{id}/scenes` · `GET/PATCH/DELETE /scenes/{id}` · `POST /scenes/{id}/publish` |
| **Stages** | `GET/POST /scenes/{id}/stages` · `PATCH/DELETE /stages/{id}` · `POST /scenes/{id}/stages/reorder` |
| **Assets** | `POST /projects/{id}/assets/upload-url` · `POST /assets/{id}/confirm` · `DELETE /assets/{id}` |
| **Public Viewer** | `GET /public/scenes/{slug}` · `POST /public/scenes/{slug}/events` |
| **Analytics** | `GET /scenes/{id}/analytics` |
| **Compiler** | `POST /scenes/{id}/import-markdown` |

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Author

Built by **Akshat Kardak**  
[github.com/AkshatKardak](https://github.com/AkshatKardak)
