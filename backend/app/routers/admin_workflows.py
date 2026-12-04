"""Admin Automation Workflow monitoring and retry endpoints."""

import math
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.admin import Administrator
from app.models.workflow import WorkflowExecution
from app.schemas.lead import WorkflowStepOut
from app.schemas.workflow import (
    PaginatedWorkflowsResponse,
    WorkflowDetailOut,
    WorkflowListItem,
    WorkflowSummaryCounts,
)
from app.services.auth_service import get_current_admin
from app.services.automation_service import retry_failed_workflow_steps

router = APIRouter(prefix="/api/admin/workflows", tags=["Admin Workflows"])


@router.get("", response_model=PaginatedWorkflowsResponse)
def list_workflows(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    all_workflows = db.query(WorkflowExecution).all()
    summary = WorkflowSummaryCounts(
        total=len(all_workflows),
        completed=sum(1 for w in all_workflows if w.status == "Completed"),
        failed=sum(1 for w in all_workflows if w.status == "Failed"),
        pending=sum(1 for w in all_workflows if w.status in {"Pending", "Running"}),
        partially_completed=sum(1 for w in all_workflows if w.status == "Partially Completed"),
    )

    q = db.query(WorkflowExecution).options(joinedload(WorkflowExecution.lead))
    if status_filter:
        q = q.filter(WorkflowExecution.status == status_filter)

    total = q.count()
    items = (
        q.order_by(desc(WorkflowExecution.started_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    total_pages = max(1, math.ceil(total / page_size))

    return PaginatedWorkflowsResponse(
        summary=summary,
        items=[
            WorkflowListItem(
                id=w.id,
                lead_id=w.lead_id,
                lead_reference=w.lead.reference_id if w.lead else "N/A",
                lead_name=w.lead.full_name if w.lead else "Unknown",
                trigger=w.trigger,
                status=w.status,
                started_at=w.started_at,
                completed_at=w.completed_at,
                duration_ms=w.duration_ms,
            )
            for w in items
        ],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.get("/{workflow_id}", response_model=WorkflowDetailOut)
def get_workflow_detail(
    workflow_id: int,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    w = (
        db.query(WorkflowExecution)
        .options(joinedload(WorkflowExecution.lead), joinedload(WorkflowExecution.steps))
        .filter(WorkflowExecution.id == workflow_id)
        .first()
    )
    if not w:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow execution not found.")

    return WorkflowDetailOut(
        id=w.id,
        lead_id=w.lead_id,
        lead_reference=w.lead.reference_id if w.lead else "N/A",
        lead_name=w.lead.full_name if w.lead else "Unknown",
        trigger=w.trigger,
        status=w.status,
        started_at=w.started_at,
        completed_at=w.completed_at,
        duration_ms=w.duration_ms,
        steps=[WorkflowStepOut.model_validate(s) for s in w.steps],
    )


@router.post("/{workflow_id}/retry", response_model=WorkflowDetailOut)
def retry_workflow(
    workflow_id: int,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    w = (
        db.query(WorkflowExecution)
        .options(joinedload(WorkflowExecution.lead), joinedload(WorkflowExecution.steps))
        .filter(WorkflowExecution.id == workflow_id)
        .first()
    )
    if not w:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow execution not found.")

    updated = retry_failed_workflow_steps(db, w)
    return WorkflowDetailOut(
        id=updated.id,
        lead_id=updated.lead_id,
        lead_reference=updated.lead.reference_id if updated.lead else "N/A",
        lead_name=updated.lead.full_name if updated.lead else "Unknown",
        trigger=updated.trigger,
        status=updated.status,
        started_at=updated.started_at,
        completed_at=updated.completed_at,
        duration_ms=updated.duration_ms,
        steps=[WorkflowStepOut.model_validate(s) for s in updated.steps],
    )
