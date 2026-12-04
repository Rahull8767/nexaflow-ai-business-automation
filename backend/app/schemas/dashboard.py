"""Pydantic schemas for Dashboard and Analytics."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel


class LabelValuePoint(BaseModel):
    label: str
    value: int


class DateCountPoint(BaseModel):
    date: str
    count: int


class DashboardSummaryResponse(BaseModel):
    total_leads: int
    new_leads: int
    hot_leads: int
    converted_leads: int
    course_enquiries: int = 0
    internship_enquiries: int = 0
    business_enquiries: int = 0
    total_published_courses: int = 0
    total_conversations: int
    successful_workflows: int
    failed_workflows: int
    conversion_rate: float
    leads_over_time: List[DateCountPoint]
    leads_by_service: List[LabelValuePoint]
    priority_distribution: List[LabelValuePoint]
    status_distribution: List[LabelValuePoint]
    workflow_success_rate: List[LabelValuePoint]


class ActivityLogOut(BaseModel):
    id: int
    event_type: str
    entity_type: str
    entity_id: Optional[str] = None
    description: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AnalyticsResponse(BaseModel):
    date_range: str
    total_leads: int
    conversion_rate: float
    average_lead_score: float
    lead_acquisition_trends: List[DateCountPoint]
    service_popularity: List[LabelValuePoint]
    source_comparison: List[LabelValuePoint]
    customer_type_distribution: List[LabelValuePoint]
    conversion_funnel: List[LabelValuePoint]
    priority_distribution: List[LabelValuePoint]
    intent_breakdown: List[LabelValuePoint]
    automation_performance: List[LabelValuePoint]
