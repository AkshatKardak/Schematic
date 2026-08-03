# Schematic

> **Turn your technical product workflow into a scroll-driven 3D explainer — in minutes, not weeks.**

Schematic is a platform that lets startups and technical teams transform hard-to-explain product workflows — data pipelines, hardware flows, order-fulfillment processes, energy systems — into animated, scroll-driven 3D explainers that can be embedded on a website or presented live. No video editor, no 3D artist, no developer required for every new update.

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
| Database | PostgreSQL (asyncpg + SQLAlchemy async) |
| Object Storage | Cloudflare R2 / AWS S3 (presigned URLs) |
| Auth | JWT (access + refresh token pair), passlib/bcrypt |
| Validation | Pydantic v2 (schemas strictly separated from ORM models) |
| Migrations | Alembic |
| Rate Limiting | slowapi (unauthenticated public endpoints) |

### DevOps
| Layer | Technology |
|---|---|
| Frontend Hosting | Vercel |
| Backend Hosting | Railway / Render |
| Storage | Cloudflare R2 |
| Containerization | Docker + docker-compose |
| CI | GitHub Actions |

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
          PostgreSQL              PostgreSQL         S3/R2
         (users/auth)         (scenes/stages/       (icons,
                                 analytics)          media)
```

### Rendering Pipeline

```
Scene JSON
    │
    ▼
Template Resolver  ──►  picks base 3D layout (positions, camera path)
    │
    ▼
Stage Mapper  ──►  places stage objects/labels along the layout
    │
    ▼
React Three Fiber Scene  ──►  renders 3D objects, lighting, materials
    │
    ▼
GSAP ScrollTrigger  ──►  binds scroll position → camera + animation + label fade
    │
    ▼
Viewer (scroll-driven) or Presentation Mode (click-through)
```

### Scene Config Format (the compiler contract)

```json
{
  "template": "linear_pipeline",
  "stages": [
    { "title": "Order Placed",       "icon": "cart",  "description": "Customer places order via storefront." },
    { "title": "Warehouse Picking",  "icon": "box",   "description": "Item located and retrieved from shelf." },
    { "title": "Dispatch",           "icon": "truck", "description": "Parcel handed to courier for delivery." }
  ],
  "theme": {
    "primary": "#B08D57",
    "background": "#0E2238"
  }
}
```

---

## Data Models

| Model | Key Fields |
|---|---|
| **User** | id, email, password_hash, name, created_at |
| **Project** | id, owner_id, name, description, visibility, created_at, updated_at |
| **Scene** | id, project_id, template_type, config_json (JSONB), published, share_slug |
| **Stage** | id, scene_id, order_index, title, description, icon_asset_id, media_asset_id, color |
| **Asset** | id, project_id, type (icon/image/video), s3_key, uploaded_at |
| **AnalyticsEvent** | id, scene_id, session_id, event_type, stage_index, timestamp |

---

## Installation & Setup

### Prerequisites

- **Node.js** v18+ and **npm** v9+
- **Python** 3.11+
- **PostgreSQL** 14+ (or use Docker Compose)
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/AkshatKardak/Schematic.git
cd Schematic
```

---

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend runs at **http://localhost:5173** by default.

> **Troubleshooting — `'vite' is not recognized`:**
> This error means `node_modules` was not installed. Run `npm install` inside the `frontend/` directory first, then retry `npm run dev`.

---

### 3. Backend Setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv

# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy the example environment file and fill in your values
cp .env.example .env
```

Edit `.env` with your database URL, JWT secret, and S3/R2 credentials (see `.env.example` for all required keys).

```bash
# Run database migrations
alembic upgrade head

# Start the development server
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

The API runs at **http://localhost:8000** and the interactive docs at **http://localhost:8000/docs**.

> **Troubleshooting — `No Python at '...\Python312\python.exe'`:**
> Your virtual environment was created with a Python interpreter that has since moved or been uninstalled. Delete the `.venv` folder (`rm -rf .venv`) and recreate it using your currently installed Python: `python -m venv .venv`.

---

### 4. Full Stack via Docker Compose (Recommended for Local Dev)

Spins up the FastAPI service + PostgreSQL in one command — no manual database setup needed.

```bash
# From the repo root
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend (Vite) | http://localhost:5173 |
| Backend (FastAPI) | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |
| PostgreSQL | localhost:5432 |

To stop: `docker compose down`  
To stop and wipe the database volume: `docker compose down -v`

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

## Build Phases (Roadmap)

| Phase | Deliverable |
|---|---|
| **Phase 1** | Auth + project CRUD + PostgreSQL schema |
| **Phase 2** | Linear Pipeline template — builder → JSON → 3D render |
| **Phase 3** | Scroll-driven playback (GSAP ScrollTrigger) on Linear template |
| **Phase 4** | Remaining templates (Hub-Spoke, Warehouse Grid, Branching) |
| **Phase 5** | Asset upload (S3/R2) + Presentation Mode |
| **Phase 6** | Analytics dashboard + Markdown-to-Scene compiler |
| **Phase 7** | Polish — sharing/embed snippet, landing page, deploy |

---

## Out of Scope (v1)

These are deliberate exclusions to keep the project finishable. Natural Phase 2 items:

- ❌ Fully freeform node-and-connector graph editor
- ❌ Real-time multi-user co-editing
- ❌ Custom 3D model uploads
- ❌ Team roles / permissions beyond single-owner
- ❌ Video export / MP4 rendering pipeline

---

## Author

Built by **Akshat Kardak**  
[github.com/AkshatKardak](https://github.com/AkshatKardak)
