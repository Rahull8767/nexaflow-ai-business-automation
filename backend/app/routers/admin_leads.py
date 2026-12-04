"""Admin Lead Management routes with filtering, pagination, export, notes, and status updates."""

import math
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.admin import Administrator
from app.models.lead import Lead
from app.schemas.lead import (
    LeadDetail,
    LeadListItem,
    LeadNoteCreateRequest,
    LeadNoteOut,
    LeadUpdateRequest,
    PaginatedLeadsResponse,
)
from app.services.auth_service import get_current_admin
from app.services.lead_service import add_lead_note, delete_lead, update_lead_status
from app.utils.csv_export import leads_to_csv

router = APIRouter(prefix="/api/admin/leads", tags=["Admin Leads"])


def _apply_lead_filters(
    query,
    search: Optional[str],
    status_filter: Optional[str],
    priority_filter: Optional[str],
    service_filter: Optional[str],
    source_filter: Optional[str],
    date_from: Optional[str],
    date_to: Optional[str],
):
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Lead.reference_id.ilike(pattern),
                Lead.full_name.ilike(pattern),
                Lead.email.ilike(pattern),
                Lead.interested_service.ilike(pattern),
            )
        )
    if status_filter:
        query = query.filter(Lead.status == status_filter)
    if priority_filter:
        query = query.filter(Lead.priority == priority_filter)
    if service_filter:
        query = query.filter(Lead.interested_service == service_filter)
    if source_filter:
        query = query.filter(Lead.source == source_filter)
    if date_from:
        try:
            dt_from = datetime.fromisoformat(date_from).replace(tzinfo=timezone.utc)
            query = query.filter(Lead.created_at >= dt_from)
        except ValueError:
            pass
    if date_to:
        try:
            dt_to = datetime.fromisoformat(date_to).replace(
                hour=23, minute=59, second=59, tzinfo=timezone.utc
            )
            query = query.filter(Lead.created_at <= dt_to)
        except ValueError:
            pass
    return query


@router.get("/export")
def export_leads_csv(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = Query(default=None),
    service: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    query = _apply_lead_filters(
        db.query(Lead), search, status_filter, priority, service, source, date_from, date_to
    )
    leads = query.order_by(desc(Lead.created_at)).all()
    csv_content = leads_to_csv(leads)
    return Response(
        content=csv_content,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="nexaflow-leads-export.csv"'},
    )


@router.get("", response_model=PaginatedLeadsResponse)
def list_leads(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    priority: Optional[str] = Query(default=None),
    service: Optional[str] = Query(default=None),
    source: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    sort: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    query = _apply_lead_filters(
        db.query(Lead), search, status_filter, priority, service, source, date_from, date_to
    )
    total = query.count()
    order_clause = asc(Lead.created_at) if sort == "asc" else desc(Lead.created_at)
    items = (
        query.order_by(order_clause)
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    total_pages = max(1, math.ceil(total / page_size))
    return PaginatedLeadsResponse(
        items=[LeadListItem.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{lead_id}", response_model=LeadDetail)
def get_lead_detail(
    lead_id: int,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    lead = (
        db.query(Lead)
        .options(
            joinedload(Lead.notes),
            joinedload(Lead.status_history),
            joinedload(Lead.workflows),
        )
        .filter(Lead.id == lead_id)
        .first()
    )
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found.")
    return LeadDetail.model_validate(lead)


@router.patch("/{lead_id}", response_model=LeadDetail)
def patch_lead_status(
    lead_id: int,
    payload: LeadUpdateRequest,
    db: Session = Depends(get_db),
    current_admin: Administrator = Depends(get_current_admin),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found.")
    updated = update_lead_status(db, lead, payload.status, current_admin.id)
    return LeadDetail.model_validate(updated)


@router.post("/{lead_id}/notes", response_model=LeadNoteOut, status_code=201)
def create_lead_note(
    lead_id: int,
    payload: LeadNoteCreateRequest,
    db: Session = Depends(get_db),
    current_admin: Administrator = Depends(get_current_admin),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found.")
    note = add_lead_note(db, lead, payload.content, current_admin.id)
    return LeadNoteOut.model_validate(note)


@router.delete("/{lead_id}", status_code=204)
def remove_lead(
    lead_id: int,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found.")
    delete_lead(db, lead)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
