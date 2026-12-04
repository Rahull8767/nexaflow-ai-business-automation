"""Knowledge Base service for lightweight keyword & relevance retrieval and CRUD."""

import re
from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.knowledge import KnowledgeEntry
from app.schemas.knowledge import KnowledgeEntryCreate, KnowledgeEntryUpdate

TOKEN_PATTERN = re.compile(r"[a-z0-9]+")

DEFAULT_KNOWLEDGE_ENTRIES = [
    {
        "title": "About NexaFlow AI (Demonstration Business)",
        "category": "Company",
        "content": (
            "NexaFlow AI is a demonstration education and technology services platform. "
            "We offer hands-on technical training programs, internship pathways, software development "
            "services, and business automation consulting. All information in this assistant is "
            "demonstration data configured in the NexaFlow AI knowledge base."
        ),
        "keywords": ["nexaflow", "about", "company", "business", "overview", "services"],
        "is_active": True,
    },
    {
        "title": "AI & Machine Learning Training",
        "category": "Courses",
        "content": (
            "Our AI & Machine Learning Training covers Python data foundations, supervised and "
            "unsupervised learning, neural network fundamentals, prompt engineering, and building "
            "practical LLM-powered applications. Duration, batch schedules, and fee details are "
            "shared directly by our admissions team upon submitting an enquiry."
        ),
        "keywords": ["ai", "machine learning", "ml", "llm", "course", "training", "deep learning"],
        "is_active": True,
    },
    {
        "title": "Full-Stack Web Development",
        "category": "Courses",
        "content": (
            "The Full-Stack Web Development program teaches modern frontend development with React, "
            "TypeScript, and Tailwind CSS alongside backend API design with Python and FastAPI, "
            "relational database modeling with PostgreSQL, and cloud deployment workflows. "
            "Specific cohort dates and pricing are provided by our team after an enquiry."
        ),
        "keywords": ["full-stack", "fullstack", "web", "react", "typescript", "fastapi", "course"],
        "is_active": True,
    },
    {
        "title": "Python Programming",
        "category": "Courses",
        "content": (
            "Our Python Programming course builds strong fundamentals in syntax, data structures, "
            "object-oriented programming, API integration, and automation scripting for beginners "
            "and working professionals. Reach out via the enquiry form for upcoming batch details."
        ),
        "keywords": ["python", "programming", "beginner", "scripting", "course", "enrol", "enroll"],
        "is_active": True,
    },
    {
        "title": "Industrial IoT Training",
        "category": "Courses",
        "content": (
            "Industrial IoT Training introduces sensor interfacing, microcontroller communication, "
            "MQTT telemetry, edge-to-cloud pipelines, and real-time monitoring dashboards. "
            "Hardware kit availability and schedule details are shared upon enquiry."
        ),
        "keywords": ["iot", "industrial iot", "sensors", "hardware", "mqtt", "embedded", "course"],
        "is_active": True,
    },
    {
        "title": "Business Automation Solutions",
        "category": "Services",
        "content": (
            "NexaFlow AI designs custom business automation solutions including AI customer "
            "assistants, lead capture and scoring pipelines, CRM workflow integrations, and "
            "automated notification systems. Submit a business enquiry to schedule a technical consultation."
        ),
        "keywords": ["automation", "business", "workflow", "crm", "chatbot", "consulting", "solution"],
        "is_active": True,
    },
    {
        "title": "Internship Enquiries",
        "category": "Internships",
        "content": (
            "We offer project-based internship opportunities in AI/LLM engineering, full-stack "
            "development, and workflow automation. Availability depends on current project tracks. "
            "Submit an Internship Enquiry with your background and preferred area to be reviewed by our team."
        ),
        "keywords": ["internship", "intern", "student", "opportunity", "project", "apply"],
        "is_active": True,
    },
    {
        "title": "Enrolment & Contact Procedure",
        "category": "Policies",
        "content": (
            "To enrol in a course, apply for an internship, or request a business consultation, "
            "submit the enquiry form with your name, email, interested service, and message. "
            "You will receive a unique reference ID (for example, NX-YYYYMMDD-XXXX) so our team "
            "can review and follow up with you."
        ),
        "keywords": ["enrol", "enroll", "apply", "contact", "team", "speak", "form", "how", "price", "fee"],
        "is_active": True,
    },
]


def _tokenize(text: str) -> set[str]:
    return set(TOKEN_PATTERN.findall(text.lower()))


def retrieve_relevant_entries(db: Session, query: str, limit: int = 4) -> List[KnowledgeEntry]:
    """Retrieve active knowledge entries ranked by keyword and token relevance."""
    active_entries = db.query(KnowledgeEntry).filter(KnowledgeEntry.is_active.is_(True)).all()
    if not active_entries:
        return []

    query_tokens = _tokenize(query)
    query_lower = query.lower()

    scored: List[tuple[int, KnowledgeEntry]] = []
    for entry in active_entries:
        score = 0
        for kw in entry.keywords or []:
            kw_lower = kw.lower()
            if kw_lower in query_lower:
                score += 5
            elif _tokenize(kw_lower) & query_tokens:
                score += 3

        title_tokens = _tokenize(entry.title)
        category_tokens = _tokenize(entry.category)
        content_tokens = _tokenize(entry.content)

        score += len(query_tokens & title_tokens) * 3
        score += len(query_tokens & category_tokens) * 2
        score += min(len(query_tokens & content_tokens), 5)

        if score > 0:
            scored.append((score, entry))

    scored.sort(key=lambda item: item[0], reverse=True)
    selected = [entry for _, entry in scored[:limit]]

    # Always include general company overview if nothing matched strongly
    if not selected:
        return active_entries[: min(2, len(active_entries))]
    return selected


def list_knowledge_entries(db: Session, active_only: bool = False) -> List[KnowledgeEntry]:
    q = db.query(KnowledgeEntry)
    if active_only:
        q = q.filter(KnowledgeEntry.is_active.is_(True))
    return q.order_by(KnowledgeEntry.id.asc()).all()


def create_knowledge_entry(db: Session, payload: KnowledgeEntryCreate) -> KnowledgeEntry:
    entry = KnowledgeEntry(
        title=payload.title,
        category=payload.category,
        content=payload.content,
        keywords=payload.keywords,
        is_active=payload.is_active,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


def update_knowledge_entry(
    db: Session, entry_id: int, payload: KnowledgeEntryUpdate
) -> Optional[KnowledgeEntry]:
    entry = db.query(KnowledgeEntry).filter(KnowledgeEntry.id == entry_id).first()
    if not entry:
        return None
    update_data = payload.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == "keywords" and value is not None:
            value = [k.strip().lower() for k in value if k.strip()]
        setattr(entry, field, value)
    db.commit()
    db.refresh(entry)
    return entry


def delete_knowledge_entry(db: Session, entry_id: int) -> bool:
    entry = db.query(KnowledgeEntry).filter(KnowledgeEntry.id == entry_id).first()
    if not entry:
        return False
    db.delete(entry)
    db.commit()
    return True


def seed_default_knowledge(db: Session) -> int:
    """Seed initial demonstration knowledge entries if the table is empty."""
    existing_count = db.query(KnowledgeEntry).count()
    if existing_count > 0:
        return 0
    for item in DEFAULT_KNOWLEDGE_ENTRIES:
        db.add(KnowledgeEntry(**item))
    db.commit()
    return len(DEFAULT_KNOWLEDGE_ENTRIES)
