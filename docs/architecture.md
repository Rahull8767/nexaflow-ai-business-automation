# NexaFlow AI — System Architecture

## Overview

NexaFlow AI uses a modular client-server architecture that keeps all sensitive credentials (`GEMINI_API_KEY`, `DATABASE_URL`, `SECRET_KEY`, `RESEND_API_KEY`) strictly on the backend.

![NexaFlow AI Architecture Diagram](./architecture.svg)

## Mermaid System Architecture

```mermaid
flowchart LR
    subgraph Client ["Client Layer (Vercel)"]
        Browser["Customer / Admin Browser"]
        PublicUI["React Public UI (Home, Services, AI Chat, Lead Form)"]
        AdminUI["Protected Admin UI (Dashboard, Leads, Workflows, KB)"]
    end

    subgraph Backend ["Application Layer (FastAPI on Render)"]
        API["REST API + CORS + Rate Limiter + Pydantic"]
        Auth["Auth Service (Argon2id + JWT + AdminSessions)"]
        KB["Knowledge Retrieval Service"]
        AI["AI Service Layer (Structured Output + Allowlist)"]
        LeadSvc["Lead Management Service (Idempotency)"]
        Auto["Automation Workflow Engine"]
        ORM["SQLAlchemy ORM + Alembic"]
    end

    subgraph External ["External & Data Layer"]
        Gemini["Google Gemini API"]
        Email["Resend Email API (Optional)"]
        DB[("PostgreSQL (Supabase) / SQLite Dev")]
    end

    Browser --> PublicUI
    Browser --> AdminUI
    PublicUI -->|HTTPS /api/*| API
    AdminUI -->|HTTPS + Bearer/Cookie| API
    API --> Auth
    API --> KB
    API --> AI
    API --> LeadSvc
    LeadSvc --> Auto
    AI -->|Backend-only API Key| Gemini
    Auto -->|Optional| Email
    Auth --> ORM
    KB --> ORM
    LeadSvc --> ORM
    Auto --> ORM
    ORM --> DB
```

## Database Entity-Relationship Diagram

```mermaid
erDiagram
    ADMINISTRATORS ||--o{ ADMIN_SESSIONS : has
    ADMINISTRATORS ||--o{ LEAD_NOTES : writes
    ADMINISTRATORS ||--o{ LEAD_STATUS_HISTORY : records
    CONVERSATIONS ||--o{ MESSAGES : contains
    CONVERSATIONS ||--o{ LEADS : links_to
    LEADS ||--o{ LEAD_NOTES : has
    LEADS ||--o{ LEAD_STATUS_HISTORY : tracks
    LEADS ||--o{ WORKFLOW_EXECUTIONS : triggers
    WORKFLOW_EXECUTIONS ||--o{ WORKFLOW_STEPS : executes
```
