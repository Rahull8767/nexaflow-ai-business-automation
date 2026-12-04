"""Email notification service using Resend API when configured."""

import logging
from datetime import datetime
from typing import Optional, Tuple

import httpx

from app.config import get_settings

logger = logging.getLogger(__name__)

RESEND_API_URL = "https://api.resend.com/emails"


def is_email_configured() -> bool:
    settings = get_settings()
    return bool(settings.EMAIL_ENABLED and settings.RESEND_API_KEY and settings.EMAIL_FROM)


def _send_via_resend(to_email: str, subject: str, text_body: str) -> Tuple[str, Optional[str]]:
    """
    Send an email via Resend REST API.
    Returns (status, safe_error_message) where status is 'Success', 'Skipped', or 'Failed'.
    """
    settings = get_settings()
    if not settings.EMAIL_ENABLED:
        return "Skipped", "Email notifications disabled (EMAIL_ENABLED=false)"
    if not settings.RESEND_API_KEY or not settings.EMAIL_FROM:
        return "Skipped", "Email provider credentials not configured"

    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.post(
                RESEND_API_URL,
                headers={
                    "Authorization": f"Bearer {settings.RESEND_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "from": settings.EMAIL_FROM,
                    "to": [to_email],
                    "subject": subject,
                    "text": text_body,
                },
            )
        if 200 <= resp.status_code < 300:
            return "Success", None
        logger.warning("Resend API returned status %s", resp.status_code)
        return "Failed", f"Email provider rejected request (HTTP {resp.status_code})"
    except Exception as exc:
        logger.error("Email delivery failed (%s): %s", type(exc).__name__, exc)
        return "Failed", f"Email delivery error ({type(exc).__name__})"


def send_admin_lead_notification(
    reference_id: str,
    full_name: str,
    interested_service: str,
    enquiry_summary: str,
    score: int,
    priority: str,
    submitted_at: datetime,
) -> Tuple[str, Optional[str]]:
    settings = get_settings()
    if not settings.EMAIL_ENABLED:
        return "Skipped", "Email notifications disabled (EMAIL_ENABLED=false)"
    if not settings.ADMIN_NOTIFICATION_EMAIL:
        return "Skipped", "ADMIN_NOTIFICATION_EMAIL not configured"

    subject = f"New {priority} Lead — NexaFlow AI ({reference_id})"
    body = (
        "A new enquiry has been received.\n\n"
        f"Lead Reference: {reference_id}\n"
        f"Customer Name: {full_name}\n"
        f"Interested Service: {interested_service}\n"
        f"Enquiry Summary: {enquiry_summary}\n"
        f"Lead Score: {score}/100\n"
        f"Lead Priority: {priority}\n"
        f"Submission Timestamp (UTC): {submitted_at.isoformat()}\n\n"
        "View the enquiry in the NexaFlow AI admin dashboard."
    )
    return _send_via_resend(settings.ADMIN_NOTIFICATION_EMAIL, subject, body)


def send_customer_acknowledgement(
    customer_email: str,
    customer_name: str,
    reference_id: str,
    interested_service: str,
) -> Tuple[str, Optional[str]]:
    subject = f"Enquiry Received — {reference_id} | NexaFlow AI"
    body = (
        f"Hello {customer_name},\n\n"
        f"Thank you for contacting NexaFlow AI regarding {interested_service}.\n"
        f"Your enquiry has been received and logged with reference number: {reference_id}.\n\n"
        "Our team will review your enquiry and follow up with you.\n\n"
        "Best regards,\n"
        "NexaFlow AI Team"
    )
    return _send_via_resend(customer_email, subject, body)
