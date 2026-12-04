"""Lead, LeadNote, LeadStatusHistory, and IdempotencyKey ORM models."""

from datetime import datetime
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base, utc_now


class Lead(Base):
    __tablename__ = "leads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    reference_id: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    phone: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    interested_service: Mapped[str] = mapped_column(String(150), nullable=False, index=True)
    customer_type: Mapped[str] = mapped_column(String(50), nullable=False)
    enquiry_message: Mapped[str] = mapped_column(Text, nullable=False)
    preferred_contact_method: Mapped[str] = mapped_column(String(30), nullable=False)
    source: Mapped[str] = mapped_column(String(50), nullable=False, default="Website", index=True)
    enquiry_type: Mapped[str] = mapped_column(
        String(40), nullable=False, default="general", server_default="general", index=True
    )
    entity_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    entity_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    company_name: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    skill_level: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    consent: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    scoring_reasons: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    priority: Mapped[str] = mapped_column(String(20), nullable=False, default="Cold", index=True)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="New", index=True)

    ai_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    suggested_follow_up: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    conversation_id: Mapped[Optional[str]] = mapped_column(
        String(64), ForeignKey("conversations.id", ondelete="SET NULL"), nullable=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    notes: Mapped[List["LeadNote"]] = relationship(
        "LeadNote", back_populates="lead", cascade="all, delete-orphan", order_by="LeadNote.created_at.desc()"
    )
    status_history: Mapped[List["LeadStatusHistory"]] = relationship(
        "LeadStatusHistory",
        back_populates="lead",
        cascade="all, delete-orphan",
        order_by="LeadStatusHistory.created_at.desc()",
    )
    workflows: Mapped[List["WorkflowExecution"]] = relationship(
        "WorkflowExecution",
        back_populates="lead",
        cascade="all, delete-orphan",
        order_by="WorkflowExecution.started_at.desc()",
    )


class LeadNote(Base):
    __tablename__ = "lead_notes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    lead_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("leads.id", ondelete="CASCADE"), nullable=False, index=True
    )
    administrator_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("administrators.id", ondelete="SET NULL"), nullable=True
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    lead: Mapped["Lead"] = relationship("Lead", back_populates="notes")


class LeadStatusHistory(Base):
    __tablename__ = "lead_status_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    lead_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("leads.id", ondelete="CASCADE"), nullable=False, index=True
    )
    previous_status: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    new_status: Mapped[str] = mapped_column(String(30), nullable=False)
    administrator_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("administrators.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    lead: Mapped["Lead"] = relationship("Lead", back_populates="status_history")


class IdempotencyKey(Base):
    __tablename__ = "idempotency_keys"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    key: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    resource_type: Mapped[str] = mapped_column(String(50), nullable=False)
    resource_id: Mapped[str] = mapped_column(String(64), nullable=False)
    response_payload: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
