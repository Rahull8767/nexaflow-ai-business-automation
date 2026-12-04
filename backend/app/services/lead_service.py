"""Lead management service: idempotent creation, status updates, notes, and deletion."""

from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.catalogue import BusinessService, Course, InternshipTrack
from app.models.conversation import Conversation
from app.models.lead import IdempotencyKey, Lead, LeadNote, LeadStatusHistory
from app.schemas.lead import LeadCreateRequest, LeadCreateResponse, VALID_SERVICES
from app.services.automation_service import log_activity, run_lead_automation_workflow
from app.utils.security import generate_lead_reference


def _generate_unique_reference(db: Session) -> str:
    for _ in range(10):
        ref = generate_lead_reference()
        exists = db.query(Lead.id).filter(Lead.reference_id == ref).first()
        if not exists:
            return ref
    return generate_lead_reference()


def create_lead_with_automation(db: Session, payload: LeadCreateRequest) -> LeadCreateResponse:
    """Create a lead (respecting idempotency key) and execute the automation workflow."""
    if payload.idempotency_key:
        existing_idem = (
            db.query(IdempotencyKey)
            .filter(IdempotencyKey.key == payload.idempotency_key)
            .first()
        )
        if existing_idem and existing_idem.response_payload:
            return LeadCreateResponse.model_validate(existing_idem.response_payload)

    # Validate interested_service against VALID_SERVICES or published catalogue entities
    allowed_names = set(VALID_SERVICES)
    allowed_names.update(
        row[0] for row in db.query(Course.title).filter(Course.status == "published").all()
    )
    allowed_names.update(
        row[0] for row in db.query(InternshipTrack.title).filter(InternshipTrack.status == "published").all()
    )
    allowed_names.update(
        row[0] for row in db.query(BusinessService.title).filter(BusinessService.status == "published").all()
    )
    if payload.interested_service not in allowed_names:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please select a valid course, internship track, or business service.",
        )

    conversation_id: Optional[str] = None
    if payload.conversation_id:
        conv = db.query(Conversation).filter(Conversation.id == payload.conversation_id).first()
        if conv:
            conversation_id = conv.id

    normalized_email = str(payload.email).lower()
    prior_same_service = (
        db.query(Lead.reference_id)
        .filter(
            Lead.email == normalized_email,
            Lead.interested_service == payload.interested_service,
        )
        .first()
    )

    reference_id = _generate_unique_reference(db)
    lead = Lead(
        reference_id=reference_id,
        full_name=payload.full_name,
        email=normalized_email,
        phone=payload.phone,
        interested_service=payload.interested_service,
        customer_type=payload.customer_type,
        enquiry_message=payload.enquiry_message,
        preferred_contact_method=payload.preferred_contact_method,
        source=payload.source,
        enquiry_type=payload.enquiry_type,
        entity_type=payload.entity_type,
        entity_id=payload.entity_id,
        company_name=payload.company_name,
        skill_level=payload.skill_level,
        consent=payload.consent,
        status="New",
        conversation_id=conversation_id,
    )
    db.add(lead)
    db.flush()

    db.add(
        LeadStatusHistory(
            lead_id=lead.id,
            previous_status=None,
            new_status="New",
            administrator_id=None,
        )
    )
    db.commit()
    db.refresh(lead)

    workflow = run_lead_automation_workflow(db, lead)
    db.refresh(lead)

    if prior_same_service:
        reasons = list(lead.scoring_reasons or [])
        reasons.append(
            f"[FLAG_REPEAT_ENQUIRY] Repeat enquiry for same email & service (previous: {prior_same_service[0]})"
        )
        lead.scoring_reasons = reasons
        db.commit()
        db.refresh(lead)

    response = LeadCreateResponse(
        id=lead.id,
        reference_id=lead.reference_id,
        priority=lead.priority,
        score=lead.score,
        status=lead.status,
        workflow_id=workflow.id,
        message=(
            f"Your enquiry has been submitted successfully. "
            f"Your reference number is {lead.reference_id}."
        ),
    )

    if payload.idempotency_key:
        db.add(
            IdempotencyKey(
                key=payload.idempotency_key,
                resource_type="lead",
                resource_id=lead.reference_id,
                response_payload=response.model_dump(),
            )
        )
        db.commit()

    return response


def update_lead_status(
    db: Session, lead: Lead, new_status: str, admin_id: int
) -> Lead:
    previous_status = lead.status
    if previous_status == new_status:
        return lead

    lead.status = new_status
    db.add(
        LeadStatusHistory(
            lead_id=lead.id,
            previous_status=previous_status,
            new_status=new_status,
            administrator_id=admin_id,
        )
    )
    log_activity(
        db=db,
        event_type="lead_status_updated",
        entity_type="lead",
        entity_id=lead.reference_id,
        description=f"Lead {lead.reference_id} status changed from {previous_status} to {new_status}",
    )
    db.commit()
    db.refresh(lead)
    return lead


def add_lead_note(
    db: Session, lead: Lead, content: str, admin_id: int
) -> LeadNote:
    note = LeadNote(
        lead_id=lead.id,
        administrator_id=admin_id,
        content=content,
    )
    db.add(note)
    log_activity(
        db=db,
        event_type="lead_note_added",
        entity_type="lead",
        entity_id=lead.reference_id,
        description=f"Internal note added to lead {lead.reference_id}",
    )
    db.commit()
    db.refresh(note)
    return note


def delete_lead(db: Session, lead: Lead) -> None:
    ref = lead.reference_id
    db.delete(lead)
    log_activity(
        db=db,
        event_type="lead_deleted",
        entity_type="lead",
        entity_id=ref,
        description=f"Lead {ref} was deleted by administrator",
    )
    db.commit()
