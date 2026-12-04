# NexaFlow AI — 5–7 Minute Demonstration Video Script

**Target Duration:** ~6 minutes 15 seconds  
**Resolution:** 1080p screen recording with clear voiceover  

---

### 0:00–0:30 — Introduction
- **Screen:** Show the live NexaFlow AI homepage (`/`).
- **Narration:** "Hello, I am [Your Name], and this is **NexaFlow AI** — *Intelligent Conversations. Automated Growth.* — built for the Codenixia Round-1 Practical Assessment. Businesses and training institutes often lose potential students or clients because enquiries arrive 24/7 and manual follow-up is slow. NexaFlow AI solves this by combining a knowledge-grounded Google Gemini assistant, a validated lead capture pipeline, an event-triggered automation engine, and a full admin dashboard."

### 0:30–1:10 — Public Interface & Services
- **Screen:** Scroll through the Hero section, Services cards, How It Works, and Contact section.
- **Narration:** "On the public website, visitors immediately see our configurable demonstration services—such as AI & Machine Learning Training, Full-Stack Web Development, Python Programming, Industrial IoT, Business Automation Solutions, and Internship Enquiries. Clicking **Enquire Now** on any service pre-selects that service in the enquiry form."

### 1:10–2:15 — AI Chatbot (Grounding, Context & Boundaries)
- **Screen:** Interact with the live AI Assistant widget.
  1. Click *"What courses are available?"*
  2. Type a contextual follow-up: *"Tell me more about the AI & Machine Learning one."*
  3. Ask about something not in the knowledge base: *"What is the exact fee in INR and guaranteed placement?"*
- **Narration:** "Our chatbot is powered by the official `google-genai` Python SDK on the FastAPI backend. Notice how it retrieves only relevant entries from our PostgreSQL knowledge base, maintains conversation history for follow-up questions, and strictly refuses to invent fees or job guarantees—instead offering to open the enquiry form."

### 2:15–3:10 — Lead Capture
- **Screen:** Click **Open Enquiry Form** from the chatbot CTA. Fill out synthetic details (e.g., *Aarav Sharma*, email, phone, *AI & Machine Learning Training*, detailed message mentioning *"enrol"* and *"speak with your team"*, check consent) and click **Submit Enquiry**.
- **Narration:** "When the user expresses interest, the form is pre-filled and linked to the conversation ID. We validate all inputs on both frontend and backend, use an idempotency key to prevent duplicate submissions, and immediately return a unique reference number like `NX-20261204-XXXX` along with the automated score and priority."

### 3:10–4:00 — Automation Workflow Engine
- **Screen:** Log into `/admin/login`, navigate to **Automation Workflows**, and click **View** on the latest workflow execution.
- **Narration:** "Submitting a lead triggers our persistent automation engine. Every step is logged in the database: lead received, data saved, rule-based score calculated (0–100), priority assigned (Hot/Warm/Cold), optional AI enquiry summary generated, optional email notifications (cleanly marked Skipped when credentials are not configured, or retried if failed), and activity logged."

### 4:00–5:00 — Admin Dashboard, Leads & Knowledge Base
- **Screen:** Show **Overview** metrics & charts, open **Leads**, view the newly submitted lead, update status to *Qualified*, add an internal note, refresh the page to prove persistence, and show **Export CSV** and **Knowledge Base**.
- **Narration:** "All metrics and Recharts visualizations are computed directly from PostgreSQL. Admins can filter leads, inspect scoring reasons, update statuses with full audit history, export formula-safe CSVs, and edit Knowledge Base entries that immediately update AI responses."

### 5:00–6:00 — Architecture & Implementation
- **Screen:** Display `docs/architecture.svg` and briefly show `backend/app/services/` in the editor.
- **Narration:** "The frontend is built with React, TypeScript, Vite, and Tailwind CSS on Vercel. The backend is FastAPI with SQLAlchemy and Alembic migrations on Render, connected to PostgreSQL on Supabase. All API keys and database credentials remain strictly on the backend, and admin routes are protected by Argon2id password hashing and server-side revocable sessions."

### 6:00–6:20 — Deployment & Conclusion
- **Screen:** Show the live hosted URL, GitHub repository, and passing test output.
- **Narration:** "Thank you for watching. The complete source code, architecture diagrams, tests, and setup documentation are available in the GitHub repository."
