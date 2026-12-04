"""Admin AI Conversation monitoring and deletion endpoints."""

import math
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.admin import Administrator
from app.models.conversation import Conversation
from app.models.lead import Lead
from app.schemas.chat import AdminConversationDetail, AdminConversationSummary, MessageOut
from app.services.auth_service import get_current_admin
from app.services.automation_service import log_activity

router = APIRouter(prefix="/api/admin/conversations", tags=["Admin Conversations"])


@router.get("")
def list_conversations(
    search: Optional[str] = Query(default=None),
    intent: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    q = db.query(Conversation).options(joinedload(Conversation.messages))
    if search:
        q = q.filter(Conversation.id.ilike(f"%{search.strip()}%"))
    if intent:
        q = q.filter(Conversation.detected_intent == intent)
    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from).replace(tzinfo=timezone.utc)
            q = q.filter(Conversation.created_at >= dt_from)
        except ValueError:
            pass
    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to).replace(
                hour=23, minute=59, second=59, tzinfo=timezone.utc
            )
            q = q.filter(Conversation.created_at <= dt_to)
        except ValueError:
            pass

    all_matching = q.order_by(desc(Conversation.last_message_at)).all()
    total = len(all_matching)
    page_items = all_matching[(page - 1) * page_size : page * page_size]

    conv_ids = [c.id for c in page_items]
    leads_by_conv = {}
    if conv_ids:
        linked_leads = db.query(Lead).filter(Lead.conversation_id.in_(conv_ids)).all()
        leads_by_conv = {l.conversation_id: l.reference_id for l in linked_leads}

    items = [
        AdminConversationSummary(
            id=c.id,
            detected_intent=c.detected_intent,
            status=c.status,
            message_count=len(c.messages),
            associated_lead_reference=leads_by_conv.get(c.id),
            created_at=c.created_at,
            last_message_at=c.last_message_at,
        )
        for c in page_items
    ]
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": max(1, math.ceil(total / page_size)),
    }


@router.get("/{conversation_id}", response_model=AdminConversationDetail)
def get_conversation_detail(
    conversation_id: str,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    conv = (
        db.query(Conversation)
        .options(joinedload(Conversation.messages))
        .filter(Conversation.id == conversation_id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")

    linked_lead = db.query(Lead).filter(Lead.conversation_id == conv.id).first()

    return AdminConversationDetail(
        id=conv.id,
        detected_intent=conv.detected_intent,
        status=conv.status,
        associated_lead_id=linked_lead.id if linked_lead else None,
        associated_lead_reference=linked_lead.reference_id if linked_lead else None,
        created_at=conv.created_at,
        last_message_at=conv.last_message_at,
        messages=[MessageOut.model_validate(m) for m in conv.messages],
    )


@router.delete("/{conversation_id}", status_code=204)
def delete_conversation(
    conversation_id: str,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    conv = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    db.delete(conv)
    log_activity(
        db=db,
        event_type="conversation_deleted",
        entity_type="conversation",
        entity_id=conversation_id,
        description=f"Conversation {conversation_id} was deleted by administrator",
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
