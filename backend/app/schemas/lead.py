"""Pydantic schemas for Lead Capture and Lead Management."""

import re
from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


VALID_SERVICES = [
    "AI & Machine Learning Training",
    "Full-Stack Web Development",
    "Python Programming",
    "Industrial IoT Training",
    "Business Automation Solutions",
    "Internship Enquiries",
    "Other / Help Me Choose",
]

CustomerType = Literal["Student", "Working professional", "Business owner", "Other"]
PreferredContactMethod = Literal["Email", "Phone"]
EnquiryType = Literal["course", "internship", "business", "general"]
LeadSource = Literal[
    "Website",
    "Chatbot",
    "Service Card",
    "Contact Form",
    "Course Page",
    "Career Pathway",
    "Internship Page",
    "Business Page",
    "Service page",
    "Contact form",
]
LeadStatus = Literal["New", "Contacted", "In Progress", "Qualified", "Converted", "Closed"]
LeadPriority = Literal["Hot", "Warm", "Cold"]

PHONE_REGEX = re.compile(r"^\+?[0-9\s\-()]{7,20}$")


class LeadCreateRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=30)
    interested_service: str = Field(..., min_length=2, max_length=150)
    customer_type: CustomerType = "Other"
    enquiry_message: str = Field(..., min_length=5, max_length=3000)
    preferred_contact_method: PreferredContactMethod = "Email"
    source: LeadSource = "Website"
    enquiry_type: EnquiryType = "general"
    entity_type: Optional[str] = Field(default=None, max_length=50)
    entity_id: Optional[int] = None
    company_name: Optional[str] = Field(default=None, max_length=150)
    skill_level: Optional[str] = Field(default=None, max_length=50)
    consent: bool
    conversation_id: Optional[str] = Field(default=None, max_length=64)
    idempotency_key: Optional[str] = Field(default=None, max_length=128)

    @field_validator("full_name", "enquiry_message", "interested_service")
    @classmethod
    def strip_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        if not PHONE_REGEX.match(cleaned):
            raise ValueError("Please enter a valid phone number (7–20 digits).")
        return cleaned

    @field_validator("consent")
    @classmethod
    def validate_consent(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Consent is required to submit an enquiry.")
        return v

    @model_validator(mode="after")
    def validate_contact_preference(self):
        if self.preferred_contact_method == "Phone" and not self.phone:
            raise ValueError("Phone number is required when preferred contact method is Phone.")
        return self


class LeadCreateResponse(BaseModel):
    id: int
    reference_id: str
    priority: str
    score: int
    status: str
    workflow_id: int
    message: str


class LeadNoteOut(BaseModel):
    id: int
    lead_id: int
    administrator_id: Optional[int] = None
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class LeadStatusHistoryOut(BaseModel):
    id: int
    lead_id: int
    previous_status: Optional[str] = None
    new_status: str
    administrator_id: Optional[int] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class WorkflowStepOut(BaseModel):
    id: int
    step_name: str
    status: str
    safe_error_message: Optional[str] = None
    retry_count: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class WorkflowExecutionSummaryOut(BaseModel):
    id: int
    lead_id: int
    trigger: str
    status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None
    steps: List[WorkflowStepOut] = []

    model_config = {"from_attributes": True}


class LeadListItem(BaseModel):
    id: int
    reference_id: str
    full_name: str
    email: str
    phone: Optional[str] = None
    interested_service: str
    customer_type: str
    preferred_contact_method: str
    source: str
    score: int
    priority: str
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class LeadDetail(LeadListItem):
    enquiry_message: str
    consent: bool
    scoring_reasons: List[str]
    ai_summary: Optional[str] = None
    suggested_follow_up: Optional[str] = None
    conversation_id: Optional[str] = None
    updated_at: datetime
    notes: List[LeadNoteOut] = []
    status_history: List[LeadStatusHistoryOut] = []
    workflows: List[WorkflowExecutionSummaryOut] = []


class LeadUpdateRequest(BaseModel):
    status: LeadStatus


class LeadNoteCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)

    @field_validator("content")
    @classmethod
    def strip_content(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Note content cannot be empty.")
        return cleaned


class PaginatedLeadsResponse(BaseModel):
    items: List[LeadListItem]
    total: int
    page: int
    page_size: int
    total_pages: int
