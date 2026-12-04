"""Admin Dashboard summary, recent activity, and analytics endpoints."""

from collections import Counter, defaultdict
from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import desc
from sqlalchemy.orm import Session

from app.database import get_db, utc_now
from app.models.activity import ActivityLog
from app.models.admin import Administrator
from app.models.catalogue import Course
from app.models.conversation import Conversation
from app.models.lead import Lead
from app.models.workflow import WorkflowExecution
from app.schemas.dashboard import (
    ActivityLogOut,
    AnalyticsResponse,
    DashboardSummaryResponse,
    DateCountPoint,
    LabelValuePoint,
)
from app.services.ai_service import get_ai_diagnostics, run_ai_connection_test
from app.services.auth_service import get_current_admin
from app.utils.rate_limit import get_client_ip, rate_limiter

router = APIRouter(prefix="/api/admin", tags=["Admin Dashboard & Analytics"])


def _get_cutoff(range_param: str) -> Optional[datetime]:
    now = utc_now()
    if range_param == "7d":
        return now - timedelta(days=7)
    if range_param == "30d":
        return now - timedelta(days=30)
    return None


def _count_to_points(counter: Counter) -> List[LabelValuePoint]:
    return [LabelValuePoint(label=k, value=v) for k, v in counter.most_common()]


@router.get("/dashboard/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    date_range: str = Query(default="30d", alias="range", pattern="^(7d|30d|all)$"),
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    cutoff = _get_cutoff(date_range)

    leads_q = db.query(Lead)
    conv_q = db.query(Conversation)
    wf_q = db.query(WorkflowExecution)
    if cutoff:
        leads_q = leads_q.filter(Lead.created_at >= cutoff)
        conv_q = conv_q.filter(Conversation.created_at >= cutoff)
        wf_q = wf_q.filter(WorkflowExecution.started_at >= cutoff)

    leads = leads_q.all()
    workflows = wf_q.all()
    total_conversations = conv_q.count()

    total_leads = len(leads)
    new_leads = sum(1 for l in leads if l.status == "New")
    hot_leads = sum(1 for l in leads if l.priority == "Hot")
    converted_leads = sum(1 for l in leads if l.status == "Converted")
    course_enquiries = sum(1 for l in leads if l.enquiry_type == "course")
    internship_enquiries = sum(1 for l in leads if l.enquiry_type == "internship")
    business_enquiries = sum(1 for l in leads if l.enquiry_type == "business")
    total_published_courses = db.query(Course).filter(Course.status == "published").count()
    conversion_rate = round((converted_leads / total_leads) * 100, 1) if total_leads > 0 else 0.0

    successful_workflows = sum(1 for w in workflows if w.status == "Completed")
    failed_workflows = sum(1 for w in workflows if w.status == "Failed")

    date_counts: dict[str, int] = defaultdict(int)
    for l in leads:
        date_str = l.created_at.strftime("%Y-%m-%d")
        date_counts[date_str] += 1
    leads_over_time = [
        DateCountPoint(date=d, count=date_counts[d]) for d in sorted(date_counts.keys())
    ]

    service_counter = Counter(l.interested_service for l in leads)
    priority_counter = Counter(l.priority for l in leads)
    status_counter = Counter(l.status for l in leads)
    wf_counter = Counter(w.status for w in workflows)

    return DashboardSummaryResponse(
        total_leads=total_leads,
        new_leads=new_leads,
        hot_leads=hot_leads,
        converted_leads=converted_leads,
        course_enquiries=course_enquiries,
        internship_enquiries=internship_enquiries,
        business_enquiries=business_enquiries,
        total_published_courses=total_published_courses,
        total_conversations=total_conversations,
        successful_workflows=successful_workflows,
        failed_workflows=failed_workflows,
        conversion_rate=conversion_rate,
        leads_over_time=leads_over_time,
        leads_by_service=_count_to_points(service_counter),
        priority_distribution=_count_to_points(priority_counter),
        status_distribution=_count_to_points(status_counter),
        workflow_success_rate=_count_to_points(wf_counter),
    )


@router.get("/dashboard/activity", response_model=List[ActivityLogOut])
def get_recent_activity(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    logs = (
        db.query(ActivityLog)
        .order_by(desc(ActivityLog.created_at))
        .limit(limit)
        .all()
    )
    return [ActivityLogOut.model_validate(item) for item in logs]


@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics(
    date_range: str = Query(default="30d", alias="range", pattern="^(7d|30d|all)$"),
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    cutoff = _get_cutoff(date_range)

    leads_q = db.query(Lead)
    conv_q = db.query(Conversation)
    wf_q = db.query(WorkflowExecution)
    if cutoff:
        leads_q = leads_q.filter(Lead.created_at >= cutoff)
        conv_q = conv_q.filter(Conversation.created_at >= cutoff)
        wf_q = wf_q.filter(WorkflowExecution.started_at >= cutoff)

    leads = leads_q.all()
    conversations = conv_q.all()
    workflows = wf_q.all()

    total_leads = len(leads)
    converted_leads = sum(1 for l in leads if l.status == "Converted")
    conversion_rate = round((converted_leads / total_leads) * 100, 1) if total_leads > 0 else 0.0
    avg_score = round(sum(l.score for l in leads) / total_leads, 1) if total_leads > 0 else 0.0

    date_counts: dict[str, int] = defaultdict(int)
    for l in leads:
        date_counts[l.created_at.strftime("%Y-%m-%d")] += 1
    trends = [DateCountPoint(date=d, count=date_counts[d]) for d in sorted(date_counts.keys())]

    funnel = [
        LabelValuePoint(label="Total Enquiries", value=total_leads),
        LabelValuePoint(
            label="Contacted / In Progress",
            value=sum(1 for l in leads if l.status in {"Contacted", "In Progress", "Qualified", "Converted"}),
        ),
        LabelValuePoint(
            label="Qualified",
            value=sum(1 for l in leads if l.status in {"Qualified", "Converted"}),
        ),
        LabelValuePoint(label="Converted", value=converted_leads),
    ]

    return AnalyticsResponse(
        date_range=date_range,
        total_leads=total_leads,
        conversion_rate=conversion_rate,
        average_lead_score=avg_score,
        lead_acquisition_trends=trends,
        service_popularity=_count_to_points(Counter(l.interested_service for l in leads)),
        source_comparison=_count_to_points(Counter(l.source for l in leads)),
        customer_type_distribution=_count_to_points(Counter(l.customer_type for l in leads)),
        conversion_funnel=funnel,
        priority_distribution=_count_to_points(Counter(l.priority for l in leads)),
        intent_breakdown=_count_to_points(Counter(c.detected_intent for c in conversations)),
        automation_performance=_count_to_points(Counter(w.status for w in workflows)),
    )


@router.get("/ai/diagnostics")
def ai_diagnostics(_: Administrator = Depends(get_current_admin)):
    return get_ai_diagnostics()


@router.post("/ai/test")
def test_ai_connection(
    request: Request,
    _: Administrator = Depends(get_current_admin),
):
    rate_limiter.check(f"admin_ai_test:{get_client_ip(request)}", limit=5)
    return run_ai_connection_test()
