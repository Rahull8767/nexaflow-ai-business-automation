"""CSV export helper with spreadsheet formula injection protection."""

import csv
import io
from typing import Iterable

from app.models.lead import Lead

FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def sanitize_csv_cell(value: object) -> str:
    """Neutralize spreadsheet formula injection by prefixing dangerous leading characters."""
    if value is None:
        return ""
    text = str(value)
    if text.startswith(FORMULA_PREFIXES):
        return "'" + text
    return text


def leads_to_csv(leads: Iterable[Lead]) -> str:
    """Serialize Lead records to a safe CSV string."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "Reference ID",
            "Full Name",
            "Email",
            "Phone",
            "Interested Service",
            "Customer Type",
            "Preferred Contact",
            "Source",
            "Score",
            "Priority",
            "Status",
            "Created At (UTC)",
        ]
    )
    for lead in leads:
        writer.writerow(
            [
                sanitize_csv_cell(lead.reference_id),
                sanitize_csv_cell(lead.full_name),
                sanitize_csv_cell(lead.email),
                sanitize_csv_cell(lead.phone or ""),
                sanitize_csv_cell(lead.interested_service),
                sanitize_csv_cell(lead.customer_type),
                sanitize_csv_cell(lead.preferred_contact_method),
                sanitize_csv_cell(lead.source),
                sanitize_csv_cell(lead.score),
                sanitize_csv_cell(lead.priority),
                sanitize_csv_cell(lead.status),
                sanitize_csv_cell(lead.created_at.isoformat() if lead.created_at else ""),
            ]
        )
    return output.getvalue()
