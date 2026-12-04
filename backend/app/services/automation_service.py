"""Event-triggered automation workflow engine with persistent step logging and retries."""

from datetime import datetime
from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from app.database import utc_now
from app.models.activity import ActivityLog
from app.models.lead import Lead
from app.models.workflow import WorkflowExecution, WorkflowStep
from app.services.ai_service import generate_lead_enrichment
from app.services.email_service import (
    send_admin_lead_notification,
    send_customer_acknowledgement,
)
from app.services.scoring_service import score_lead

MAX_STEP_RETRIES = 3

WORKFLOW_STEP_ORDER = [
    "lead_received",
    "data_saved",
    "lead_score_calculated",
    "priority_assigned",
    "ai_summary_generated",
    "admin_notification",
    "customer_acknowledgement",
    "activity_recorded",
]


def log_activity(
    db: Session,
    event_type: str,
    entity_type: str,
    entity_id: Optional[str],
    description: str,
) -> ActivityLog:
    entry = ActivityLog(
        event_type=event_type,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description,
    )
    db.add(entry)
    return entry


def _compute_workflow_status(steps: List[WorkflowStep]) -> str:
    statuses = {s.status for s in steps}
    if "Failed" in statuses:
        core_failed = any(
            s.step_name in {"lead_received", "data_saved", "lead_score_calculated", "priority_assigned"}
            and s.status == "Failed"
            for s in steps
        )
        return "Failed" if core_failed else "Partially Completed"
    if "Pending" in statuses or "Running" in statuses:
        return "Running"
    return "Completed"


def run_lead_automation_workflow(db: Session, lead: Lead) -> WorkflowExecution:
    """
    Execute the primary lead automation workflow synchronously with persistent step records.
    External actions (AI summary, email) never cause a valid lead submission to fail.
    """
    started_at = utc_now()
    workflow = WorkflowExecution(
        lead_id=lead.id,
        trigger="lead_submitted",
        status="Running",
        started_at=started_at,
    )
    db.add(workflow)
    db.flush()

    steps_by_name: Dict[str, WorkflowStep] = {}
    for step_name in WORKFLOW_STEP_ORDER:
        step = WorkflowStep(
            workflow_execution_id=workflow.id,
            step_name=step_name,
            status="Pending",
        )
        db.add(step)
        steps_by_name[step_name] = step
    db.flush()

    # Step 1: Lead received
    s1 = steps_by_name["lead_received"]
    s1.started_at = utc_now()
    s1.status = "Success"
    s1.completed_at = utc_now()

    # Step 2: Data saved
    s2 = steps_by_name["data_saved"]
    s2.started_at = utc_now()
    s2.status = "Success"
    s2.completed_at = utc_now()

    # Step 3 & 4: Score calculation & priority assignment
    s3 = steps_by_name["lead_score_calculated"]
    s4 = steps_by_name["priority_assigned"]
    s3.started_at = utc_now()
    s4.started_at = utc_now()
    scoring = score_lead(
        interested_service=lead.interested_service,
        enquiry_message=lead.enquiry_message,
        phone=lead.phone,
    )
    lead.score = scoring.score
    lead.scoring_reasons = scoring.reasons
    lead.priority = scoring.priority
    s3.status = "Success"
    s3.completed_at = utc_now()
    s4.status = "Success"
    s4.completed_at = utc_now()

    # Step 5: Optional AI summary
    s5 = steps_by_name["ai_summary_generated"]
    s5.started_at = utc_now()
    summary, follow_up, ai_err = generate_lead_enrichment(
        full_name=lead.full_name,
        interested_service=lead.interested_service,
        customer_type=lead.customer_type,
        enquiry_message=lead.enquiry_message,
    )
    if summary:
        lead.ai_summary = summary
        lead.suggested_follow_up = follow_up
        s5.status = "Success"
    else:
        is_unconfigured = ai_err and "not configured" in ai_err.lower()
        s5.status = "Skipped" if is_unconfigured else "Failed"
        s5.safe_error_message = ai_err
    s5.completed_at = utc_now()

    # Step 6: Optional admin email notification
    s6 = steps_by_name["admin_notification"]
    s6.started_at = utc_now()
    adm_status, adm_err = send_admin_lead_notification(
        reference_id=lead.reference_id,
        full_name=lead.full_name,
        interested_service=lead.interested_service,
        enquiry_summary=lead.ai_summary or lead.enquiry_message[:200],
        score=lead.score,
        priority=lead.priority,
        submitted_at=lead.created_at,
    )
    s6.status = adm_status
    s6.safe_error_message = adm_err
    s6.completed_at = utc_now()

    # Step 7: Optional customer acknowledgement email
    s7 = steps_by_name["customer_acknowledgement"]
    s7.started_at = utc_now()
    cust_status, cust_err = send_customer_acknowledgement(
        customer_email=lead.email,
        customer_name=lead.full_name,
        reference_id=lead.reference_id,
        interested_service=lead.interested_service,
    )
    s7.status = cust_status
    s7.safe_error_message = cust_err
    s7.completed_at = utc_now()

    # Step 8: Activity recorded
    s8 = steps_by_name["activity_recorded"]
    s8.started_at = utc_now()
    log_activity(
        db=db,
        event_type="lead_created",
        entity_type="lead",
        entity_id=lead.reference_id,
        description=(
            f"New {lead.priority} lead {lead.reference_id} ({lead.full_name}) "
            f"for {lead.interested_service} — Score {lead.score}/100"
        ),
    )
    if adm_status == "Failed":
        log_activity(
            db=db,
            event_type="email_failed",
            entity_type="workflow",
            entity_id=str(workflow.id),
            description=f"Admin email notification failed for lead {lead.reference_id}: {adm_err}",
        )
    s8.status = "Success"
    s8.completed_at = utc_now()

    completed_at = utc_now()
    workflow.completed_at = completed_at
    workflow.duration_ms = max(1, int((completed_at - started_at).total_seconds() * 1000))
    workflow.status = _compute_workflow_status(list(steps_by_name.values()))

    log_activity(
        db=db,
        event_type="workflow_executed",
        entity_type="workflow",
        entity_id=str(workflow.id),
        description=f"Workflow #{workflow.id} for {lead.reference_id} finished with status: {workflow.status}",
    )

    db.commit()
    db.refresh(workflow)
    return workflow


def retry_failed_workflow_steps(db: Session, workflow: WorkflowExecution) -> WorkflowExecution:
    """
    Retry only failed external steps on a workflow execution, respecting retry limits
    and preventing duplicate successful email deliveries.
    """
    lead = workflow.lead
    retry_started = utc_now()
    retried_any = False

    for step in workflow.steps:
        if step.status != "Failed":
            continue
        if step.retry_count >= MAX_STEP_RETRIES:
            continue

        retried_any = True
        step.retry_count += 1
        step.started_at = utc_now()

        if step.step_name == "ai_summary_generated":
            summary, follow_up, ai_err = generate_lead_enrichment(
                full_name=lead.full_name,
                interested_service=lead.interested_service,
                customer_type=lead.customer_type,
                enquiry_message=lead.enquiry_message,
            )
            if summary:
                lead.ai_summary = summary
                lead.suggested_follow_up = follow_up
                step.status = "Success"
                step.safe_error_message = None
            else:
                step.status = "Skipped" if (ai_err and "not configured" in ai_err.lower()) else "Failed"
                step.safe_error_message = ai_err

        elif step.step_name == "admin_notification":
            adm_status, adm_err = send_admin_lead_notification(
                reference_id=lead.reference_id,
                full_name=lead.full_name,
                interested_service=lead.interested_service,
                enquiry_summary=lead.ai_summary or lead.enquiry_message[:200],
                score=lead.score,
                priority=lead.priority,
                submitted_at=lead.created_at,
            )
            step.status = adm_status
            step.safe_error_message = adm_err

        elif step.step_name == "customer_acknowledgement":
            cust_status, cust_err = send_customer_acknowledgement(
                customer_email=lead.email,
                customer_name=lead.full_name,
                reference_id=lead.reference_id,
                interested_service=lead.interested_service,
            )
            step.status = cust_status
            step.safe_error_message = cust_err

        step.completed_at = utc_now()

    if retried_any:
        workflow.status = _compute_workflow_status(workflow.steps)
        workflow.completed_at = utc_now()
        if workflow.started_at:
            started = workflow.started_at
            if started.tzinfo is None:
                started = started.replace(tzinfo=retry_started.tzinfo)
            workflow.duration_ms = max(1, int((workflow.completed_at - started).total_seconds() * 1000))
        log_activity(
            db=db,
            event_type="workflow_retried",
            entity_type="workflow",
            entity_id=str(workflow.id),
            description=f"Workflow #{workflow.id} retried; current status: {workflow.status}",
        )
        db.commit()
        db.refresh(workflow)

    return workflow
