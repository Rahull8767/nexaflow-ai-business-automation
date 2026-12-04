# NexaFlow AI — Technical Interview (Viva) Preparation Guide

## Key Architecture & Implementation Q&A

### 1. Why did you choose FastAPI?
FastAPI provides native async support, automatic OpenAPI/Swagger documentation, strict request/response validation via Pydantic v2, dependency injection (`Depends(get_db)`, `Depends(get_current_admin)`), and high performance for I/O-bound LLM and database operations.

### 2. Why did you choose React + TypeScript?
React enables modular, reusable UI components (`ChatAssistant`, `LeadForm`, `AdminLayout`), while TypeScript catches API contract mismatches at compile time. Vite provides fast builds and clean environment variable separation (`VITE_*`).

### 3. Why did you use PostgreSQL (with SQLite for local dev)?
PostgreSQL provides ACID transactions, foreign key constraints, JSON column support (`scoring_reasons`, `keywords`), and reliable persistence in production (Supabase). SQLAlchemy ORM + Alembic migrations allow the exact same models to run on SQLite locally and PostgreSQL in production.

### 4. How does the Google Gemini integration work?
The backend uses the official `google-genai` SDK (`backend/app/services/ai_service.py`). It passes a strict system prompt, retrieved knowledge entries, and the recent conversation window, and requests structured JSON output validated against `AIResponseSchema` (`reply`, `intent`, `interested_service`, `lead_interest`, `suggested_action`, `confidence`).

### 5. How is conversation context maintained securely?
Each conversation gets a unique ID (`conv_...`) and a cryptographically random `session_token`. Only the SHA-256 hash (`session_token_hash`) is stored in the `conversations` table. Subsequent messages and history fetches require the matching `session_token`, preventing IDOR/enumeration attacks.

### 6. How does knowledge retrieval reduce hallucinations?
Instead of sending the entire database or relying on model memory, `knowledge_service.py` tokenizes the user query and scores active `KnowledgeEntry` rows by keyword, title, category, and content overlap. Only the top relevant entries are injected into the Gemini prompt, and system instructions forbid inventing prices, schedules, or policies.

### 7. How does lead scoring work?
`scoring_service.py` uses transparent, deterministic rules capped between 0 and 100:
- Explicit enrolment/purchase intent: `+35`
- Consultation/human contact request: `+25`
- Specific service selected: `+15`
- Valid phone number provided: `+10`
- Detailed enquiry (>= 40 chars): `+15`
Classification: `70–100 = Hot`, `40–69 = Warm`, `0–39 = Cold`. Every lead stores `scoring_reasons` so admins can audit the score.

### 8. What happens if AI generation or email delivery fails?
Lead persistence and rule-based scoring commit reliably first. Optional external steps (`ai_summary_generated`, `admin_notification`, `customer_acknowledgement`) catch exceptions, record `Skipped` (if unconfigured) or `Failed` (with a safe error message), and never block lead submission. Admins can retry failed steps from the Workflows page without duplicating already-succeeded emails.

### 9. How do you prevent duplicate lead submissions?
The frontend generates a UUID `idempotency_key` per form attempt and disables the submit button while processing. The backend checks the `idempotency_keys` table and returns the original `LeadCreateResponse` if the same key is submitted again.

### 10. How do you secure admin routes and API keys?
- Passwords are hashed with **Argon2id** (`argon2-cffi`).
- Login issues a signed JWT backed by a server-side `admin_sessions` table, supporting both `HttpOnly` cookies and `Authorization: Bearer` headers, with instant revocation on `/api/auth/logout`.
- `GEMINI_API_KEY`, `SECRET_KEY`, `DATABASE_URL`, and `RESEND_API_KEY` exist only in backend environment variables—never in `frontend/`.

---

## Source Code Walkthrough
- `backend/app/main.py`: FastAPI app, CORS, centralized exception handlers, lifespan seeding.
- `backend/app/routers/public.py`: Public health, services, chat, and lead submission endpoints.
- `backend/app/services/ai_service.py`: Gemini structured output & failure handling.
- `backend/app/services/knowledge_service.py`: Keyword/relevance retrieval & CRUD.
- `backend/app/services/scoring_service.py`: Rule-based lead scoring.
- `backend/app/services/automation_service.py`: Persistent workflow execution & step retries.
- `backend/app/services/auth_service.py`: Argon2id & revocable session authentication.
- `frontend/src/components/chatbot/ChatAssistant.tsx`: Live AI chat UI with Markdown & lead handoff.
- `frontend/src/components/leads/LeadForm.tsx`: Validated lead capture with idempotency.
