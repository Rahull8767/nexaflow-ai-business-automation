"""Rule-based transparent lead scoring and priority classification service."""

from dataclasses import dataclass
from typing import List, Optional

from app.schemas.lead import VALID_SERVICES


ENROLMENT_KEYWORDS = (
    "enrol",
    "enroll",
    "join",
    "register",
    "sign up",
    "signup",
    "buy",
    "purchase",
    "start",
    "admission",
    "apply",
)

CONSULTATION_KEYWORDS = (
    "consult",
    "consultation",
    "call",
    "speak",
    "talk",
    "demo",
    "meeting",
    "discuss",
    "team",
    "human",
    "contact me",
)


SCORING_VERSION = "v1.0"


@dataclass
class ScoringResult:
    score: int
    priority: str
    reasons: List[str]
    rule_ids: List[str]
    version: str = SCORING_VERSION


def score_lead(
    interested_service: str,
    enquiry_message: str,
    phone: Optional[str],
) -> ScoringResult:
    """
    Calculate a transparent 0-100 lead score and priority classification.
    Never uses demographic characteristics or protected personal attributes.
    """
    score = 0
    reasons: List[str] = []
    rule_ids: List[str] = []
    msg_lower = enquiry_message.lower()

    if any(kw in msg_lower for kw in ENROLMENT_KEYWORDS):
        score += 35
        rule_ids.append("RULE_ENROLMENT_INTENT")
        reasons.append("[RULE_ENROLMENT_INTENT] Explicit enrolment or purchase intent (+35)")

    if any(kw in msg_lower for kw in CONSULTATION_KEYWORDS):
        score += 25
        rule_ids.append("RULE_CONSULTATION_REQUEST")
        reasons.append("[RULE_CONSULTATION_REQUEST] Requests consultation or human contact (+25)")

    if interested_service and interested_service != "Other / Help Me Choose":
        score += 15
        rule_ids.append("RULE_SPECIFIC_SERVICE")
        reasons.append(f"[RULE_SPECIFIC_SERVICE] Specific item selected: {interested_service} (+15)")

    if phone and phone.strip():
        score += 10
        rule_ids.append("RULE_PHONE_PROVIDED")
        reasons.append("[RULE_PHONE_PROVIDED] Valid phone number provided (+10)")

    if len(enquiry_message.strip()) >= 40:
        score += 15
        rule_ids.append("RULE_DETAILED_ENQUIRY")
        reasons.append("[RULE_DETAILED_ENQUIRY] Detailed enquiry message provided (+15)")

    score = max(0, min(100, score))

    if score >= 70:
        priority = "Hot"
    elif score >= 40:
        priority = "Warm"
    else:
        priority = "Cold"

    if not reasons:
        rule_ids.append("RULE_BASELINE")
        reasons.append("[RULE_BASELINE] Baseline enquiry submitted (0)")

    return ScoringResult(
        score=score,
        priority=priority,
        reasons=reasons,
        rule_ids=rule_ids,
        version=SCORING_VERSION,
    )
