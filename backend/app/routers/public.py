"""Public API routes: health, services, AI chatbot, and lead capture."""

import uuid
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, status
from sqlalchemy import text
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.database import get_db, utc_now
from app.models.catalogue import Course
from app.models.conversation import Conversation, Message
from app.schemas.catalogue import CourseRecommendationOut
from app.schemas.chat import (
    ChatMessageRequest,
    ChatMessageResponse,
    ConversationMessagesResponse,
    CreateConversationResponse,
    KnowledgeSourceRef,
    MessageOut,
)
from app.schemas.lead import LeadCreateRequest, LeadCreateResponse, VALID_SERVICES
from app.services.ai_service import generate_chat_response
from app.services.email_service import is_email_configured
from app.services.knowledge_service import retrieve_relevant_entries
from app.services.lead_service import create_lead_with_automation
from app.utils.rate_limit import get_client_ip, rate_limiter
from app.utils.security import constant_time_compare, generate_token, hash_token

router = APIRouter(prefix="/api", tags=["Public"])

SERVICES_CATALOG = [
    {
        "id": "ai-ml-training",
        "name": "AI & Machine Learning Training",
        "category": "Training Course",
        "description": (
            "Master Python data foundations, supervised & unsupervised learning, neural networks, "
            "and practical LLM application engineering."
        ),
        "highlights": ["Hands-on Projects", "LLM & Prompt Engineering", "Mentor Guidance"],
    },
    {
        "id": "full-stack-web",
        "name": "Full-Stack Web Development",
        "category": "Training Course",
        "description": (
            "Build production-ready web apps with React, TypeScript, Tailwind CSS, FastAPI, "
            "PostgreSQL, and modern cloud deployment."
        ),
        "highlights": ["React + TypeScript", "FastAPI + SQLAlchemy", "Cloud Deployment"],
    },
    {
        "id": "python-programming",
        "name": "Python Programming",
        "category": "Training Course",
        "description": (
            "Develop strong programming fundamentals in Python, data structures, OOP, APIs, "
            "and practical automation scripting."
        ),
        "highlights": ["Beginner Friendly", "Automation Scripts", "Real Exercises"],
    },
    {
        "id": "industrial-iot",
        "name": "Industrial IoT Training",
        "category": "Training Course",
        "description": (
            "Learn sensor interfacing, MQTT telemetry, edge-to-cloud data pipelines, and "
            "real-time monitoring dashboards."
        ),
        "highlights": ["Telemetry & MQTT", "Edge Pipelines", "Dashboarding"],
    },
    {
        "id": "business-automation",
        "name": "Business Automation Solutions",
        "category": "Business Service",
        "description": (
            "Custom AI assistants, automated lead qualification, CRM integrations, and "
            "workflow orchestration tailored for growing teams."
        ),
        "highlights": ["AI Assistants", "Lead Scoring", "Workflow Orchestration"],
    },
    {
        "id": "internship-enquiries",
        "name": "Internship Enquiries",
        "category": "Career Track",
        "description": (
            "Project-based internship tracks in AI/LLM engineering, full-stack development, "
            "and intelligent automation workflows."
        ),
        "highlights": ["Real Deliverables", "Code Reviews", "Architecture Practice"],
    },
    {
        "id": "other-help-me-choose",
        "name": "Other / Help Me Choose",
        "category": "General Guidance",
        "description": (
            "Not sure which program or automation service fits best? Submit a general enquiry "
            "and our team will help guide you."
        ),
        "highlights": ["Tailored Guidance", "Course & Service Advice", "No Obligation"],
    },
]

WELCOME_MESSAGE = (
    "Hello! I am **NexaFlow AI**, your business & training assistant. "
    "Ask me about our training courses, internships, or business automation services, "
    "or let me know if you would like to submit an enquiry."
)


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    settings = get_settings()
    db_status = "connected"
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"

    return {
        "status": "ok" if db_status == "connected" else "degraded",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "database": db_status,
        "ai_configured": bool(settings.GEMINI_API_KEY),
        "email_configured": is_email_configured(),
        "timestamp": utc_now().isoformat(),
    }


@router.get("/services")
def list_services():
    return {"services": SERVICES_CATALOG, "valid_service_names": VALID_SERVICES}


@router.post("/chat/conversations", response_model=CreateConversationResponse, status_code=201)
def create_conversation(request: Request, db: Session = Depends(get_db)):
    settings = get_settings()
    rate_limiter.check(f"chat_init:{get_client_ip(request)}", settings.RATE_LIMIT_CHAT_PER_MINUTE)

    conv_id = f"conv_{uuid.uuid4().hex[:16]}"
    session_token = generate_token(32)
    now = utc_now()

    conversation = Conversation(
        id=conv_id,
        session_token_hash=hash_token(session_token),
        detected_intent="unknown",
        status="active",
        created_at=now,
        last_message_at=now,
    )
    db.add(conversation)
    db.flush()

    welcome = Message(
        conversation_id=conv_id,
        role="assistant",
        content=WELCOME_MESSAGE,
        detected_intent="general_question",
        suggested_action="none",
        created_at=now,
    )
    db.add(welcome)
    db.commit()

    return CreateConversationResponse(
        conversation_id=conv_id,
        session_token=session_token,
        welcome_message=WELCOME_MESSAGE,
        created_at=now,
    )


def _verify_conversation_ownership(conversation: Optional[Conversation], session_token: Optional[str]) -> Conversation:
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    if not session_token:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Missing conversation session token.")
    provided_hash = hash_token(session_token)
    if not constant_time_compare(provided_hash, conversation.session_token_hash):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to access this conversation.",
        )
    return conversation


@router.post("/chat/message", response_model=ChatMessageResponse)
def send_chat_message(
    payload: ChatMessageRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    rate_limiter.check(f"chat_msg:{get_client_ip(request)}", settings.RATE_LIMIT_CHAT_PER_MINUTE)

    conversation = (
        db.query(Conversation).filter(Conversation.id == payload.conversation_id).first()
    )
    conversation = _verify_conversation_ownership(conversation, payload.session_token)

    prior_messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.asc())
        .all()
    )

    user_msg = Message(
        conversation_id=conversation.id,
        role="user",
        content=payload.message,
        created_at=utc_now(),
    )
    db.add(user_msg)
    db.flush()

    knowledge_entries = retrieve_relevant_entries(db, payload.message, limit=4)
    published_courses = (
        db.query(Course)
        .options(joinedload(Course.category))
        .filter(Course.status == "published")
        .all()
    )
    ai_output, ai_available, safe_error = generate_chat_response(
        user_message=payload.message,
        history=prior_messages,
        knowledge_entries=knowledge_entries,
        published_courses=published_courses,
        page_context=payload.page_context,
    )

    if not ai_available or ai_output is None:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=safe_error or "Unable to generate a response. Please try again.",
        )

    course_by_slug = {c.slug: c for c in published_courses}
    recommended_courses: list[CourseRecommendationOut] = []
    for slug in ai_output.recommended_course_slugs:
        c = course_by_slug.get(slug)
        if c:
            recommended_courses.append(
                CourseRecommendationOut(
                    id=c.id,
                    slug=c.slug,
                    title=c.title,
                    category_name=c.category.name if c.category else "",
                    difficulty=c.difficulty,
                    reason=f"Recommended based on your interest in {c.category.name if c.category else c.difficulty}.",
                )
            )

    assistant_msg = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=ai_output.reply,
        detected_intent=ai_output.intent,
        suggested_action=ai_output.suggested_action,
        interested_service=ai_output.interested_service,
        created_at=utc_now(),
    )
    db.add(assistant_msg)

    conversation.last_message_at = utc_now()
    if ai_output.intent != "unknown":
        conversation.detected_intent = ai_output.intent

    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return ChatMessageResponse(
        conversation_id=conversation.id,
        user_message=MessageOut.model_validate(user_msg),
        assistant_message=MessageOut.model_validate(assistant_msg),
        intent=ai_output.intent,
        interested_service=ai_output.interested_service,
        lead_interest=ai_output.lead_interest,
        suggested_action=ai_output.suggested_action,
        ai_available=True,
        knowledge_sources=[
            KnowledgeSourceRef(id=e.id, title=e.title, category=e.category)
            for e in knowledge_entries
        ],
        recommended_courses=recommended_courses,
    )


@router.get("/chat/conversations/{conversation_id}/messages", response_model=ConversationMessagesResponse)
def get_conversation_messages(
    conversation_id: str,
    x_session_token: Optional[str] = Header(default=None, alias="X-Session-Token"),
    session_token: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    token = x_session_token or session_token
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    conversation = _verify_conversation_ownership(conversation, token)

    return ConversationMessagesResponse(
        conversation_id=conversation.id,
        detected_intent=conversation.detected_intent,
        created_at=conversation.created_at,
        last_message_at=conversation.last_message_at,
        messages=[MessageOut.model_validate(m) for m in conversation.messages],
    )


@router.post("/leads", response_model=LeadCreateResponse, status_code=201)
def submit_lead(
    payload: LeadCreateRequest,
    request: Request,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    rate_limiter.check(f"lead_submit:{get_client_ip(request)}", settings.RATE_LIMIT_LEADS_PER_MINUTE)
    return create_lead_with_automation(db, payload)
