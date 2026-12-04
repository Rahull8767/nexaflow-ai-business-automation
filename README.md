# NexaFlow AI — Intelligent Conversations. Automated Growth.

An AI-powered business automation, lead capture, and customer engagement platform built for the **Codenixia Round-1 Practical Assessment (AI / LLM / Automation Internship Program)**.

---

## 1. Problem Statement & Proposed Solution

### Problem
Training institutes and technology service businesses receive enquiries across all hours, often losing high-intent prospects due to slow manual responses, unorganized contact forms, and lack of automated lead qualification.

### Solution
**NexaFlow AI** unifies:
1. A **knowledge-grounded Google Gemini AI Assistant** that answers customer questions using verified business data and maintains conversation context.
2. A **validated Lead Capture System** integrated directly into the website, services catalog, and chatbot.
3. A **persistent Automation Workflow Engine** that scores leads (0–100), classifies priority (`Hot` / `Warm` / `Cold`), optionally generates AI summaries and email notifications, and logs every step.
4. A **protected Admin Dashboard** with real-time database analytics, lead management, CSV export, workflow monitoring/retries, conversation auditing, and live Knowledge Base editing.

---

## 2. Key Features

- **Public Website:** Hero with live interactive AI assistant, configurable Services catalog with pre-filled enquiry modal, How It Works flow, and Contact section.
- **Gemini AI Assistant:** Structured JSON responses (`GeminiStructuredOutput` -> `AIResponseSchema`), per-message intent detection, contextual enquiry actions bound to each assistant message, backend-verified knowledge-source citations, Hindi & English support, conversation ownership tokens, `AbortController` cancellation on New Chat, and graceful `503` error/retry handling.
- **Knowledge Base Retrieval:** Keyword and token-overlap relevance retrieval from PostgreSQL/SQLite (not vector RAG); admin CRUD updates AI context immediately.
- **Automated Lead Qualification:** Transparent rule-based scoring (`0–100`, version `v1.0`) with `[RULE_*]` identifiers, repeat-enquiry flagging (`[FLAG_REPEAT_ENQUIRY]`), and idempotent lead creation (`NX-YYYYMMDD-XXXX`).
- **Automation Workflow Engine:** Persistent `workflow_executions` and `workflow_steps` with step-level status (`Success`, `Skipped`, `Failed`), activity logging, and safe idempotent retries.
- **Admin Console:** Argon2id + revocable server-side sessions, Overview charts (Recharts), Leads management + CSV formula-injection protection, AI Conversations viewer, Automation monitor, Knowledge Base manager, Analytics, and AI Connection Diagnostics (`GET /api/admin/ai/diagnostics`, `POST /api/admin/ai/test`).

---

## 3. Technology Stack

| Layer | Technology | Why Selected |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS | Component modularity, type safety, fast production builds |
| **UI & Charts** | Lucide React, Recharts, React Hook Form, React Markdown | Accessible icons, responsive charts, validated forms, XSS-safe Markdown |
| **Backend** | Python 3.13, FastAPI, Pydantic v2 | Async-ready REST API, strict schema validation, OpenAPI docs |
| **ORM & Migrations** | SQLAlchemy 2.0, Alembic | Clean relational modeling, portable across SQLite (dev) & PostgreSQL (prod) |
| **AI / LLM** | Google Gemini (`google-genai` SDK) | Official SDK with structured JSON schema output & configurable model |
| **Auth & Security** | Argon2id (`argon2-cffi`), PyJWT, server-side `admin_sessions` | Industry-standard password hashing & revocable sessions |
| **Email (Optional)** | Resend REST API (`httpx`) | Simple transactional email with graceful skip/retry when unconfigured |
| **Hosting** | Vercel (Frontend), Render (Backend), Supabase (PostgreSQL) | Production-grade, zero-ops cloud deployment |

---

## 4. System Architecture & Workflow Flowchart

![NexaFlow AI 2.0 Workflow Flowchart](docs/workflow-flowchart.svg)

```mermaid
flowchart TD
    A["Visitor (Home / Courses / Search / Pathways)"] --> B["AI Career Counsellor or Contextual Form"]
    B --> C["POST /api/chat/message (KB + Published Courses -> Gemini API)"]
    B --> D["POST /api/leads (Pydantic Validation + Idempotency Key)"]
    D --> E["Persist Lead (NX-YYYYMMDD-XXXX) & WorkflowExecution"]
    E --> F["Rule-Based Scoring (0–100) -> Hot / Warm / Cold"]
    F --> G["Optional Gemini Summary & Resend Email (Skipped if unconfigured)"]
    G --> H["Activity Logged -> Admin Dashboard & Workflow Monitor"]
```

See [docs/architecture.md](docs/architecture.md), [docs/workflow-flowchart.svg](docs/workflow-flowchart.svg), and [docs/architecture.svg](docs/architecture.svg) for the full system architecture, customer-to-admin flowchart, and database ER diagrams.

---

## 5. Lead Scoring Methodology

Every submitted enquiry is scored deterministically between `0` and `100` (no demographic or protected attributes are used):

| Rule | Points |
| :--- | :---: |
| Explicit enrolment or purchase intent keywords | +35 |
| Requests consultation or human contact | +25 |
| Specific service selected | +15 |
| Valid phone number provided | +10 |
| Detailed enquiry message (>= 40 characters) | +15 |

- **70–100:** `Hot`
- **40–69:** `Warm`
- **0–39:** `Cold`

---

## 6. Local Installation & Startup

### Prerequisites
- Python 3.11+ (tested on 3.13)
- Node.js 20+ and npm

### Backend Setup
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate | macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and set GEMINI_API_KEY, SECRET_KEY, ADMIN_EMAIL, ADMIN_PASSWORD
alembic upgrade head
python scripts/seed.py
python scripts/create_admin.py
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173` for the public website and `http://localhost:5173/admin/login` for the admin console.

---

## 7. Running Tests

### Backend (Pytest)
```bash
cd backend
pytest -v
```

### Frontend (Vitest + Production Build)
```bash
cd frontend
npm test
npm run build
```

---

## 8. API Overview

- **Public:** `GET /api/health`, `GET /api/services`, `POST /api/chat/conversations`, `POST /api/chat/message`, `GET /api/chat/conversations/{id}/messages`, `POST /api/leads`
- **Auth:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Admin:** `/api/admin/leads` (+ `/export`, `/notes`), `/api/admin/dashboard/summary`, `/api/admin/dashboard/activity`, `/api/admin/analytics`, `/api/admin/workflows` (+ `/retry`), `/api/admin/conversations`, `/api/admin/knowledge`

Interactive Swagger documentation is available at `http://localhost:8000/docs`.

---

## 9. Deployment Guide (Vercel + Render + Supabase)

1. **Supabase (PostgreSQL):** Create a project and copy the PostgreSQL connection string into `DATABASE_URL`.
2. **Render (Backend):** Deploy `backend/` using `backend/render.yaml` (`pip install -r requirements.txt && alembic upgrade head`, start with `uvicorn app.main:app --host 0.0.0.0 --port $PORT`). Set `APP_ENV=production`, `DATABASE_URL`, `GEMINI_API_KEY`, `SECRET_KEY`, `FRONTEND_URL`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
3. **Vercel (Frontend):** Deploy `frontend/` with build command `npm run build` and output directory `dist`. Set `VITE_API_BASE_URL` to your Render backend URL. `frontend/vercel.json` handles SPA client-side routing.

---

## 10. Security Measures

- Argon2id password hashing + revocable server-side sessions
- Anonymous chat session ownership verification via SHA-256 token hashes
- Sliding-window rate limiting on chat, lead submission, and login endpoints
- Idempotency keys to prevent duplicate lead submissions
- Prompt injection resistance & explicit action allowlist (`none`, `open_lead_form`, `suggest_service`, `request_clarification`)
- Spreadsheet formula injection sanitization on CSV exports
- Strict CORS origins; all API keys and DB credentials isolated on the backend

---

## 11. Known Limitations & Future Improvements

- **Rate limiting** is currently in-memory per backend instance; for multi-worker horizontal scaling, move to Redis or database-backed rate limits.
- **Knowledge retrieval** uses keyword and token-overlap scoring; adding vector embeddings (`pgvector`) is a natural next step for semantic search.
- **Demonstration Data:** All listed courses and services are clearly labeled demonstration entries.

---

## 12. Supporting Documentation

- [System Architecture](docs/architecture.md)
- [5–7 Minute Demo Video Script](docs/demo-video-script.md)
- [Technical Interview (Viva) Preparation](docs/viva-preparation.md)
