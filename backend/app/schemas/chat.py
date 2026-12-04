"""Pydantic schemas for AI Chatbot endpoints."""

from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator

from app.schemas.catalogue import CourseRecommendationOut


SupportedIntent = Literal[
    "general_question",
    "course_enquiry",
    "internship_enquiry",
    "pricing_enquiry",
    "business_enquiry",
    "technical_support",
    "human_assistance",
    "unrelated",
    "unknown",
]

SupportedAction = Literal[
    "none",
    "open_lead_form",
    "suggest_service",
    "request_clarification",
    "open_course",
    "open_pathway",
    "compare_courses",
    "request_consultation",
]


class GeminiStructuredOutput(BaseModel):
    """Schema passed to Gemini API (must NOT have default values)."""

    reply: str
    intent: SupportedIntent
    interested_service: Optional[str]
    lead_interest: bool
    suggested_action: SupportedAction
    confidence: Optional[float]
    recommended_course_slugs: List[str]


class AIResponseSchema(BaseModel):
    """Validated structured output contract used internally by the backend."""

    reply: str = Field(..., min_length=1, max_length=4000)
    intent: SupportedIntent = "unknown"
    interested_service: Optional[str] = Field(default=None, max_length=150)
    lead_interest: bool = False
    suggested_action: SupportedAction = "none"
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    recommended_course_slugs: List[str] = Field(default_factory=list)


class PageContextIn(BaseModel):
    page_type: str = Field(default="general", max_length=60)
    entity_slug: Optional[str] = Field(default=None, max_length=150)
    entity_title: Optional[str] = Field(default=None, max_length=200)


class CreateConversationResponse(BaseModel):
    conversation_id: str
    session_token: str
    welcome_message: str
    created_at: datetime


class ChatMessageRequest(BaseModel):
    conversation_id: str = Field(..., min_length=8, max_length=64)
    session_token: str = Field(..., min_length=16, max_length=256)
    message: str = Field(..., min_length=1, max_length=2000)
    page_context: Optional[PageContextIn] = None

    @field_validator("message")
    @classmethod
    def strip_and_validate_message(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty.")
        return cleaned


class MessageOut(BaseModel):
    id: int
    role: str
    content: str
    detected_intent: Optional[str] = None
    suggested_action: Optional[str] = None
    interested_service: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class KnowledgeSourceRef(BaseModel):
    id: int
    title: str
    category: str


class ChatMessageResponse(BaseModel):
    conversation_id: str
    user_message: MessageOut
    assistant_message: MessageOut
    intent: SupportedIntent
    interested_service: Optional[str] = None
    lead_interest: bool
    suggested_action: SupportedAction
    ai_available: bool = True
    knowledge_sources: List[KnowledgeSourceRef] = []
    recommended_courses: List[CourseRecommendationOut] = []


class ConversationMessagesResponse(BaseModel):
    conversation_id: str
    detected_intent: str
    created_at: datetime
    last_message_at: datetime
    messages: List[MessageOut]


class AdminConversationSummary(BaseModel):
    id: str
    detected_intent: str
    status: str
    message_count: int
    associated_lead_reference: Optional[str] = None
    created_at: datetime
    last_message_at: datetime


class AdminConversationDetail(BaseModel):
    id: str
    detected_intent: str
    status: str
    associated_lead_id: Optional[int] = None
    associated_lead_reference: Optional[str] = None
    created_at: datetime
    last_message_at: datetime
    messages: List[MessageOut]
