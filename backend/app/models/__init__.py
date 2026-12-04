"""ORM model registry."""

from app.models.activity import ActivityLog
from app.models.admin import AdminSession, Administrator
from app.models.catalogue import (
    BusinessService,
    CareerPathway,
    CareerPathwayStep,
    Category,
    Course,
    CourseFAQ,
    CourseModule,
    InternshipTrack,
)
from app.models.conversation import Conversation, Message
from app.models.knowledge import KnowledgeEntry
from app.models.lead import IdempotencyKey, Lead, LeadNote, LeadStatusHistory
from app.models.workflow import WorkflowExecution, WorkflowStep

__all__ = [
    "ActivityLog",
    "AdminSession",
    "Administrator",
    "BusinessService",
    "CareerPathway",
    "CareerPathwayStep",
    "Category",
    "Conversation",
    "Course",
    "CourseFAQ",
    "CourseModule",
    "IdempotencyKey",
    "InternshipTrack",
    "KnowledgeEntry",
    "Lead",
    "LeadNote",
    "LeadStatusHistory",
    "Message",
    "WorkflowExecution",
    "WorkflowStep",
]
