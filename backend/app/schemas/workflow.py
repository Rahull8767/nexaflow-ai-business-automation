"""Pydantic schemas for Automation Workflows."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

from app.schemas.lead import WorkflowStepOut


class WorkflowListItem(BaseModel):
    id: int
    lead_id: int
    lead_reference: str
    lead_name: str
    trigger: str
    status: str
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_ms: Optional[int] = None


class WorkflowDetailOut(WorkflowListItem):
    steps: List[WorkflowStepOut]


class WorkflowSummaryCounts(BaseModel):
    total: int
    completed: int
    failed: int
    pending: int
    partially_completed: int


class PaginatedWorkflowsResponse(BaseModel):
    summary: WorkflowSummaryCounts
    items: List[WorkflowListItem]
    total: int
    page: int
    page_size: int
    total_pages: int
