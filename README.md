# LLM MetaForge

**LLM MetaForge — Intelligent Meta-Prompt Optimization System**  
*From raw intent to engineered prompts.*

A production-oriented full-stack Generative AI studio that transforms raw user tasks into structured, domain-appropriate, copy-paste-ready prompts through task classification, dynamic strategy selection, injection-hardened prompt construction, 6-criterion evaluation, and bounded self-refinement.

---

## Key Capabilities

- **Modular 6-Stage Optimization Pipeline:** Classifies intent and domain (coding, research, education, writing, business, data analysis, creative, general), detects or honors target role, selects validated strategies, constructs context-aware prompts, evaluates quality against a fixed rubric, and runs bounded refinement only when beneficial.
- **Injection-Hardened Prompt Boundaries:** Untrusted user task, context, and constraint inputs are delimiter-neutralized and isolated inside XML tags so user input cannot override system-level prompt-engineering rules.
- **Honest Rubric Evaluation:** Compares baseline vs. optimized prompts across **Clarity**, **Specificity**, **Context Completeness**, **Constraint Coverage**, **Output Structure**, and **Intent Preservation**. Scores are explicitly labeled as **LLM-generated estimated assessments**, and malformed evaluator responses return `status: "unavailable"` instead of defaulting to a perfect score.
- **Clean Studio Workspace:** Preserves the warm-paper and slate architectural design while adding auto/manual role and strategy selection, collapsible Advanced Options, editable output, side-by-side comparison, `.md`/`.txt` exports, real latency/token metrics, keyboard shortcuts (`Ctrl/Cmd + Enter`), and accessible status/error handling.
- **Local Prompt History & Templates:** Client-side `localStorage` persistence with search, category filter, rename, duplicate, delete confirmation (`<dialog>`), version history, and 6 domain-specific reusable templates. Prompts are never stored on the backend.
- **Production Hardening:** Typed provider error handling (`503` missing key, `502` auth/model/network error, `429` rate limit, `504` timeout), pooled HTTP keep-alive connections (`httpx`), bounded exponential backoff for transient errors only, per-IP sliding-window rate limiting, strict Pydantic v2 validation, configured CORS, `X-Request-ID` tracing, structured JSON logs (no private prompt logging by default), and security headers.

---

## Architecture

```mermaid
flowchart LR
    UI["LLM MetaForge Studio (React + Vite + Tailwind)"] -->|POST /api/optimize| API["LLM MetaForge API (FastAPI)"]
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

### n8n Integration Status
The repository includes [prompt-optimize.json](n8n/workflows/prompt-optimize.json) as an **optional** webhook integration (`docker compose --profile n8n up -d`). The core studio communicates directly with the FastAPI backend (`/api/optimize`, `/ready`, `/api/config`), so n8n is **not required** to run LLM MetaForge.

---

## Technical Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 5.8, Vite 6, Tailwind CSS 4, Motion 12, Lucide React, React Router 7 |
| **Backend** | Python 3.12+ (tested on 3.14), FastAPI, Uvicorn, Pydantic v2, httpx (keep-alive pool), python-dotenv |
| **LLM Provider** | Groq OpenAI-compatible Chat Completions API (`llama-3.1-8b-instant` default, configurable via `GROQ_MODEL`) |
| **Testing** | pytest, FastAPI TestClient, httpx MockTransport, Vitest, React Testing Library, jsdom |
| **Containers & CI** | Docker, Nginx reverse proxy, Docker Compose (with optional `n8n` profile), GitHub Actions |

---

## Quick Start (Local Development)

### 1. Backend Setup

```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
source .venv/bin/activate

pip install -r requirements-dev.txt
cp .env.example .env
```

Edit `.env` and set your real Groq API key (server-side only):

```env
GROQ_API_KEY=your_groq_api_key_here
```

Start the API:

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Liveness: `http://127.0.0.1:8000/health`
- Readiness: `http://127.0.0.1:8000/ready`
- Interactive OpenAPI Docs: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:3000`. In local development, Vite proxies `/api`, `/health`, and `/ready` to `http://127.0.0.1:8000`.

---

## Environment Variables

See [`.env.example`](.env.example) and [`frontend/.env.example`](frontend/.env.example) for full details.

| Variable | Side | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `GROQ_API_KEY` | Backend | *(required)* | Groq API key; never exposed to the browser |
| `GROQ_MODEL` | Backend | `llama-3.1-8b-instant` | Groq model identifier |
| `GROQ_TIMEOUT_SECONDS` | Backend | `30` | HTTP request timeout per LLM call |
| `GROQ_MAX_RETRIES` | Backend | `2` | Retries on transient errors (`429`, `5xx`, network, timeout) |
| `ALLOWED_ORIGINS` | Backend | localhost origins | Comma-separated CORS origins (never `*` with credentials) |
| `RATE_LIMIT_PER_MINUTE` | Backend | `20` | Per-IP sliding-window limit on `/api/optimize` |
| `MAX_DESCRIPTION_CHARS` | Backend | `4000` | Maximum input task characters |
| `REFINEMENT_SCORE_THRESHOLD` | Backend | `72` | Triggers refinement when initial estimated score is below threshold |
| `MAX_REFINEMENT_ITERATIONS` | Backend | `1` | Bounds extra LLM refinement passes (max `2`) |
| `LOG_USER_PROMPTS` | Backend | `false` | Privacy flag; keeps user prompt text out of logs |
| `VITE_API_URL` | Frontend | `""` | Optional deployed backend origin (leave empty for Vite/Nginx proxy) |

---

## API Reference

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/` | Service metadata (`LLM MetaForge API`, tagline, version, attribution) |
| `GET` | `/health` | Liveness check (`200 OK`, `service: "llm-metaforge-api"`) |
| `GET` | `/ready` | Checks `GROQ_API_KEY` configuration (`200` ready, `503` not ready) |
| `GET` | `/api/config` | Public non-secret limits, categories, strategies, and output formats |
| `POST` | `/api/optimize` | Runs the optimization pipeline and returns `OptimizeResponse` |

All errors return a consistent JSON structure:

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

## Docker Deployment

```bash
cp .env.example .env
# Add GROQ_API_KEY to .env
docker compose up --build -d
```

Optional n8n workflow profile:

```bash
docker compose --profile n8n up -d
```

---

## Testing

### Backend (Mocked + Optional Live)
```bash
pytest -v -m "not live"
```

To run the real Groq integration test when `GROQ_API_KEY` is configured:
```bash
pytest -v -m live
```

### Frontend
```bash
cd frontend
npm run lint
npm test
npm run build
```

---

## Known Limitations

- **Live Groq credentials:** No `.env` or `GROQ_API_KEY` is present in this environment; real end-to-end LLM responses could not be tested until a key is supplied.
- **Rate limiter scope:** The sliding-window rate limiter is in-memory per process; multi-replica production deployments should use Redis or an API gateway limiter.
- **Estimated scores:** Prompt quality scores are produced by an LLM rubric evaluator and are directional estimates rather than objective downstream task benchmarks.
- **Browser storage:** Prompt history uses `localStorage` (`llm_metaforge_history_v1`, up to 60 items, 10 versions each) and stays local to a single browser profile.

---

## Attribution & License

Repository: [Namanraj-0007/LLM-MetaForge](https://github.com/Namanraj-0007/LLM-MetaForge)  
Developed & enhanced by **Namandip Raj**.  
Original open-source foundation: [BhaveshBhakta/LLM-Based-Meta-Prompt-Optimization-System](https://github.com/BhaveshBhakta/LLM-Based-Meta-Prompt-Optimization-System).  
Original frontend SPDX identifier preserved: `Apache-2.0`.
