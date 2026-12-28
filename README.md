<div align="center">

  <img src="docs/assets/metaforge-banner.svg" alt="LLM MetaForge — Intelligent Meta-Prompt Optimization System" width="100%" />

  <br />

  <h1>LLM MetaForge</h1>
  <p><strong>Intelligent Meta-Prompt Optimization System</strong> · <em>From raw intent to engineered prompts.</em></p>

  <p>
    <a href="https://github.com/Namanraj-0007/LLM-MetaForge/actions/workflows/ci.yml"><img src="https://img.shields.io/badge/CI-GitHub_Actions-455f88?style=flat-square" alt="CI" /></a>
    <img src="https://img.shields.io/badge/Backend-FastAPI_%7C_Pydantic_v2-39537c?style=flat-square" alt="FastAPI" />
    <img src="https://img.shields.io/badge/Frontend-React_19_%7C_TypeScript_%7C_Vite_6-455f88?style=flat-square" alt="React 19" />
    <img src="https://img.shields.io/badge/LLM-Groq_API-323232?style=flat-square" alt="Groq API" />
    <img src="https://img.shields.io/badge/Tests-20_Backend_%2B_8_Frontend-455f88?style=flat-square" alt="Tests" />
    <img src="https://img.shields.io/badge/License-Apache_2.0-5f5f5f?style=flat-square" alt="License Apache-2.0" />
  </p>

  <p>
    <a href="#live-demo-walkthrough">Demo Video</a> ·
    <a href="#screenshots">Screenshots</a> ·
    <a href="#3d-pipeline-architecture">Architecture</a> ·
    <a href="#quick-start">Quick Start</a> ·
    <a href="#api-reference">API Docs</a>
  </p>

</div>

---

## Live Demo Walkthrough

The animated preview below plays directly inside GitHub and walks through the live **LLM MetaForge** landing page, subtle 3D hero tilt interaction, transformation view, 6-stage pipeline visualizer, Studio Workspace, Reusable Templates modal, and expanded Advanced Options.

<div align="center">
  <img src="docs/media/metaforge-demo.gif" alt="LLM MetaForge Live Walkthrough Demo" width="100%" />
  <br />
  <p>
    <sub>
      🎬 Full-resolution H.264 video available at
      <a href="docs/media/metaforge-demo.mp4"><strong>docs/media/metaforge-demo.mp4</strong></a>
      (1280×800 · 0.31 MB) — click to download or view raw playback.
    </sub>
  </p>
</div>

---

## 3D Pipeline Architecture

<div align="center">
  <img src="docs/assets/metaforge-pipeline-3d.svg" alt="3D Isometric 6-Stage Prompt Optimization Pipeline" width="100%" />
</div>

<br />

```mermaid
flowchart LR
    UI["LLM MetaForge Studio (React 19 + Vite + Tailwind)"] -->|POST /api/optimize| API["LLM MetaForge API (FastAPI)"]
    API --> MW["Request ID · Rate Limit · Security Headers"]
    MW --> P1["1. Task & Role Classifier"]
    P1 --> P2["2. Strategy Selector (or Manual)"]
    P2 --> P3["3. Domain Prompt Architect"]
    P3 --> P4["4. 6-Criterion Evaluator"]
    P4 -->|score < threshold| P5["5. Bounded Refiner + Re-eval"]
    P5 --> RESP["Validated OptimizeResponse"]
    P4 -->|score >= threshold| RESP
    P1 & P2 & P3 & P4 & P5 -->|pooled httpx + bounded retries| GROQ["Groq Chat Completions API"]
    OPT["Optional: n8n Webhook"] -.-> API
```

---

## Screenshots

### Desktop Experience

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/hero-landing.png" alt="LLM MetaForge Hero Landing Page" />
      <p align="center"><strong>Landing Page &amp; Interactive 3D Hero Visual</strong><br /><sub>Warm-paper architectural theme with mouse-responsive depth</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/transformation.png" alt="Structured Transformation Comparison" />
      <p align="center"><strong>Structured Transformation</strong><br /><sub>Side-by-side raw draft vs. engineered prompt structure</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/pipeline.png" alt="6-Stage Optimization Pipeline Visualizer" />
      <p align="center"><strong>Methodology &amp; Pipeline Visualizer</strong><br /><sub>Dark inverse showcase detailing the 6-stage architecture</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/studio-workspace.png" alt="LLM MetaForge Studio Workspace" />
      <p align="center"><strong>LLM MetaForge Studio Workspace</strong><br /><sub>Honest readiness notice when <code>GROQ_API_KEY</code> is missing</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/studio-templates.png" alt="Reusable Prompt Templates Modal" />
      <p align="center"><strong>Reusable Prompt Templates</strong><br /><sub>Native accessible <code>&lt;dialog&gt;</code> with 6 domain templates</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/studio-advanced.png" alt="Studio Workspace with Advanced Options" />
      <p align="center"><strong>Loaded Template &amp; Advanced Options</strong><br /><sub>Custom role, context, constraints, output format, and strategies</sub></p>
    </td>
  </tr>
</table>

### Mobile Responsive View

<div align="center">
  <img src="docs/screenshots/mobile-studio.png" alt="LLM MetaForge Mobile Studio View" width="320" />
  <br />
  <sub>Reflows cleanly across phones, tablets, and desktop viewports (390×844 capture)</sub>
</div>

---

## Key Capabilities

| Feature | What It Does |
| :--- | :--- |
| **Task & Role Classification** | Detects intent and domain (`coding`, `research`, `education`, `writing`, `business`, `data_analysis`, `creative`, `general`) with automatic or custom role support. |
| **Validated Strategy Selection** | Selects up to 3 strategies from 9 supported patterns (`role_prompting`, `task_decomposition`, `structured_output`, `step_back`, `few_shot`, `one_shot`, `zero_shot`, `self_critique`, `comparative_analysis`). Manual mode skips the strategy LLM call. |
| **Injection-Hardened Construction** | Wraps untrusted user task, context, and constraint inputs in delimiter-neutralized XML tags and enforces strict anti-override instructions. |
| **6-Criterion Rubric Evaluation** | Scores original vs. optimized prompts across **Clarity**, **Specificity**, **Context Completeness**, **Constraint Coverage**, **Output Structure**, and **Intent Preservation**. Always labeled as *estimated assessments* — never fakes a `10/10` score on malformed JSON. |
| **Bounded Self-Refinement** | Runs a single targeted refinement pass only when the score falls below threshold, re-evaluates it, and keeps whichever draft scores higher. |
| **Local History & Templates** | Browser-local `localStorage` persistence (`llm_metaforge_history_v1`) with search, category filter, rename, duplicate, delete confirmation (`<dialog>`), version history, and 6 domain templates. Prompts are never stored on the server. |
| **Production Hardening** | Pooled `httpx` keep-alive connections, typed error handling (`503`/`502`/`429`/`504`/`422`), bounded exponential backoff for transient errors only, per-IP sliding-window rate limiting, configured CORS, `X-Request-ID`, structured JSON logs, and security headers. |

---

## Technical Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend Studio** | React 19, TypeScript 5.8, Vite 6 (code-split vendor chunks + lazy route), Tailwind CSS 4, Motion 12, Lucide React, React Router 7 |
| **Backend API** | Python 3.12+ (tested on 3.14), FastAPI, Uvicorn, Pydantic v2, `httpx` (pooled keep-alive client), `python-dotenv` |
| **LLM Provider** | Groq OpenAI-compatible Chat Completions API (`llama-3.1-8b-instant` default, configurable via `GROQ_MODEL`) |
| **Testing & QA** | `pytest`, FastAPI `TestClient`, `httpx.MockTransport`, Vitest, React Testing Library, `jsdom` |
| **Containers & CI** | Docker, Nginx reverse proxy, Docker Compose (optional `n8n` profile), GitHub Actions |

---

## Quick Start

### 1. Backend (`LLM MetaForge API`)

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements-dev.txt
cp .env.example .env
```

Add your server-side Groq API key to `.env`:

```env
GROQ_API_KEY=your_groq_api_key_here
```

Start the backend server:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API Root: `http://127.0.0.1:8000/`
- Liveness: `http://127.0.0.1:8000/health`
- Readiness: `http://127.0.0.1:8000/ready`
- Swagger Docs: `http://127.0.0.1:8000/docs`

### 2. Frontend (`LLM MetaForge Studio`)

```bash
cd frontend
npm install
npm run dev
```

Open **`http://127.0.0.1:3000`**. Vite automatically proxies `/api`, `/health`, and `/ready` to `http://127.0.0.1:8000`.

### 3. Optional Docker Compose

```bash
cp .env.example .env
# Add GROQ_API_KEY to .env
docker compose up --build -d
```

Optional `n8n` webhook profile (not required for core operation):

```bash
docker compose --profile n8n up -d
```

---

## Environment Variables

See [`.env.example`](.env.example) and [`frontend/.env.example`](frontend/.env.example).

| Variable | Side | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `GROQ_API_KEY` | Backend | *(required)* | Server-side Groq API key (never exposed to browser) |
| `GROQ_MODEL` | Backend | `llama-3.1-8b-instant` | Groq model identifier |
| `GROQ_TIMEOUT_SECONDS` | Backend | `30` | HTTP request timeout per LLM call |
| `GROQ_MAX_RETRIES` | Backend | `2` | Bounded retries for transient errors (`429`, `5xx`, network, timeout) |
| `ALLOWED_ORIGINS` | Backend | localhost origins | Comma-separated CORS origins (never `*` with credentials) |
| `RATE_LIMIT_PER_MINUTE` | Backend | `20` | Per-IP sliding-window limit on `/api/optimize` |
| `MAX_DESCRIPTION_CHARS` | Backend | `4000` | Maximum input task character count |
| `REFINEMENT_SCORE_THRESHOLD` | Backend | `72` | Triggers refinement when initial estimated score is below threshold |
| `MAX_REFINEMENT_ITERATIONS` | Backend | `1` | Bounds extra refinement passes (max `2`) |
| `LOG_USER_PROMPTS` | Backend | `false` | Privacy flag keeping user prompt text out of logs |
| `VITE_API_URL` | Frontend | `""` | Optional deployed backend origin (empty uses Vite/Nginx proxy) |

---

## API Reference

| Method | Endpoint | Response |
| :--- | :--- | :--- |
| `GET` | `/` | `LLM MetaForge API` metadata, tagline, version, and attribution |
| `GET` | `/health` | Liveness probe (`200 OK`, `service: "llm-metaforge-api"`) |
| `GET` | `/ready` | Checks `GROQ_API_KEY` configuration (`200` ready / `503` not ready) |
| `GET` | `/api/config` | Public limits, categories, strategies, and output formats |
| `POST` | `/api/optimize` | Runs the optimization pipeline and returns `OptimizeResponse` |

Example structured error response:

```json
{
  "error_code": "llm_not_configured",
  "message": "GROQ_API_KEY is not configured on the server.",
  "detail": "Create a .env file in the project root with a valid GROQ_API_KEY and restart the backend.",
  "request_id": "a1b2c3d4...",
  "retryable": false
}
```

---

## Verification & Testing

```bash
# Backend unit & integration tests (mocked Groq)
pytest -v -m "not live"

# Optional live Groq test (requires GROQ_API_KEY)
pytest -v -m live

# Frontend typecheck, unit/component tests, and production build
cd frontend
npm run lint
npm test
npm run build
```

| Suite | Result |
| :--- | :--- |
| Backend `pytest` | **20 passed, 1 skipped** (`test_live_groq.py` skipped when `GROQ_API_KEY` unset) |
| Frontend `tsc --noEmit` | **Passed** (0 errors) |
| Frontend `vitest run` | **8 passed** across 3 test files |
| Frontend `vite build` | **Succeeded** (`index` 242.42 kB / 75.66 kB gzip; lazy `Optimizer` 55.35 kB / 14.46 kB gzip) |
| Prod Audit (`npm audit --omit=dev`) | **0 vulnerabilities** |

---

## Project Structure

```text
LLM-MetaForge/
├── app/
│   ├── main.py              # FastAPI app factory, lifespan, CORS & error handlers
│   ├── config.py            # Typed environment settings loader
│   ├── errors.py            # Typed LLM exception hierarchy
│   ├── middleware.py        # Request ID, security headers, rate limiter, JSON logs
│   ├── schemas.py           # Strict Pydantic v2 request/response schemas
│   ├── routes/              # /health, /ready, /api/config, /api/optimize
│   └── services/            # classifier, strategy selector, architect, evaluator, refiner, pooled Groq client
├── frontend/
│   ├── public/favicon.svg   # Geometric isometric MetaForge emblem
│   └── src/
│       ├── components/      # MetaForgeLogo (flat + 3D), HeroVisual, PipelineVisualizer, Optimizer, etc.
│       ├── lib/             # api.ts, storage.ts, templates.ts, export.ts
│       ├── types/           # TypeScript schema definitions
│       └── __tests__/       # Vitest & React Testing Library specs
├── docs/
│   ├── assets/              # Animated 3D isometric banner & pipeline SVGs
│   ├── screenshots/         # Real desktop & mobile screenshots
│   └── media/               # Animated GIF & H.264 MP4 walkthrough demo
├── n8n/                     # Optional webhook workflow JSON
├── tests/                   # Backend pytest suite (+ optional live Groq test)
├── Dockerfile.backend
├── docker-compose.yml
└── README.md
```

---

## Known Limitations

- **Live Groq credentials:** No `.env` or `GROQ_API_KEY` is configured in the capture environment, so screenshots and video honestly show the `503` readiness banner rather than fabricated AI output. Add your key in `.env` and run `pytest -v -m live` to verify live generation.
- **In-memory rate limiter:** Single-process per worker; multi-replica deployments should use Redis or an API gateway limiter.
- **Estimated scores:** Rubric scores are LLM-generated estimates, not objective downstream benchmarks.
- **Local browser storage:** Prompt history stays in `localStorage` on a single browser profile (max 60 items, 10 versions each).

---

## Attribution & License

- **Repository:** [Namanraj-0007/LLM-MetaForge](https://github.com/Namanraj-0007/LLM-MetaForge)
- **Developed & enhanced by:** **Namandip Raj**
- **Original open-source foundation:** [BhaveshBhakta/LLM-Based-Meta-Prompt-Optimization-System](https://github.com/BhaveshBhakta/LLM-Based-Meta-Prompt-Optimization-System) (`Apache-2.0`)
