# NexaFlow AI 2.0 — Architecture & Flowcharts

## 1. End-to-End Platform & Automation Flowchart

![NexaFlow AI 2.0 Workflow Flowchart](./workflow-flowchart.svg)

### Customer Discovery to Lead Qualification Flowchart

```mermaid
flowchart TD
    A["Visitor Opens NexaFlow AI (Home / Courses / Search / Pathways)"] --> B{"How does visitor engage?"}
    B -->|Browse & Search| C["Catalogue / Course Detail / Compare"]
    B -->|Ask AI Counsellor| D["POST /api/chat/message (with page_context + session_token)"]
    D --> E["Backend Retrieves Knowledge Entries + Published Courses"]
    E --> F["Google Gemini API (Structured JSON Output)"]
    F --> G{"Validates Action & Course Slugs"}
    G -->|Course Match| H["Render Course Recommendation Cards + KB Citations"]
    G -->|Enquiry Intent| I["Show Contextual Enquiry Button (Prefilled Service)"]
    C --> J["Click Enquire / Request Consultation"]
    H --> J
    I --> J
    J --> K["Submit Contextual Lead Form (POST /api/leads + idempotency_key)"]
    K --> L["Backend Pydantic Validation + Duplicate Check"]
    L --> M["Commit Lead (NX-YYYYMMDD-XXXX) + Create WorkflowExecution"]
    M --> N["Rule-Based Scoring (0–100, v1.0) -> Hot / Warm / Cold"]
    N --> O["Optional AI Summary (Gemini)"]
    O --> P["Optional Email Notifications (Resend) — Skipped if unconfigured"]
    P --> Q["Log Activity + Update Workflow Status (Completed / Partially Completed)"]
    Q --> R["Visible Immediately in Protected Admin Console"]
```

---

## 2. System Architecture Diagram

![NexaFlow AI Architecture Diagram](./architecture.svg)

```mermaid
flowchart LR
    subgraph Client ["Client Layer (Vercel)"]
        Browser["Customer / Admin Browser"]
        PublicUI["React 2.0 Public UI (Courses, Pathways, Search, Compare, Floating AI)"]
        AdminUI["Protected Admin UI (Overview, Leads, Courses CMS, Workflows, Analytics)"]
    end

    subgraph Backend ["Application Layer (FastAPI on Render)"]
        API["REST API + CORS + Rate Limiter + Pydantic"]
        Auth["Auth Service (Argon2id + JWT + AdminSessions)"]
        Cat["Catalogue & Search Service"]
        KB["Knowledge Retrieval Service"]
        AI["AI Service Layer (Structured Output + Diagnostics)"]
        LeadSvc["Lead Service (Idempotency + Repeat Flagging)"]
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
    API --> Cat
    API --> KB
    API --> AI
    API --> LeadSvc
    LeadSvc --> Auto
    AI -->|Backend-only API Key| Gemini
    Auto -->|Optional| Email
    Auth --> ORM
    Cat --> ORM
    KB --> ORM
    LeadSvc --> ORM
    Auto --> ORM
    ORM --> DB
```

---

## 3. Database Entity-Relationship Diagram

```mermaid
erDiagram
    CATEGORIES ||--o{ COURSES : groups
    COURSES ||--o{ COURSE_MODULES : contains
    COURSES ||--o{ COURSE_FAQS : has
    CAREER_PATHWAYS ||--o{ CAREER_PATHWAY_STEPS : orders
    COURSES ||--o{ CAREER_PATHWAY_STEPS : linked_in
    ADMINISTRATORS ||--o{ ADMIN_SESSIONS : owns
    ADMINISTRATORS ||--o{ LEAD_NOTES : writes
    ADMINISTRATORS ||--o{ LEAD_STATUS_HISTORY : records
    CONVERSATIONS ||--o{ MESSAGES : contains
    CONVERSATIONS ||--o{ LEADS : links_to
    LEADS ||--o{ LEAD_NOTES : has
    LEADS ||--o{ LEAD_STATUS_HISTORY : tracks
    LEADS ||--o{ WORKFLOW_EXECUTIONS : triggers
    WORKFLOW_EXECUTIONS ||--o{ WORKFLOW_STEPS : executes
```
