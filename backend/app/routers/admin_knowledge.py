"""Admin Knowledge Base management routes."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.admin import Administrator
from app.schemas.knowledge import KnowledgeEntryCreate, KnowledgeEntryOut, KnowledgeEntryUpdate
from app.services.auth_service import get_current_admin
from app.services.automation_service import log_activity
from app.services.knowledge_service import (
    create_knowledge_entry,
    delete_knowledge_entry,
    list_knowledge_entries,
    update_knowledge_entry,
)

router = APIRouter(prefix="/api/admin/knowledge", tags=["Admin Knowledge Base"])


@router.get("", response_model=List[KnowledgeEntryOut])
def get_knowledge_entries(
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    entries = list_knowledge_entries(db)
    return [KnowledgeEntryOut.model_validate(e) for e in entries]


@router.post("", response_model=KnowledgeEntryOut, status_code=201)
def add_knowledge_entry(
    payload: KnowledgeEntryCreate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    entry = create_knowledge_entry(db, payload)
    log_activity(
        db=db,
        event_type="knowledge_created",
        entity_type="knowledge",
        entity_id=str(entry.id),
        description=f"Knowledge entry created: {entry.title}",
    )
    db.commit()
    return KnowledgeEntryOut.model_validate(entry)


@router.patch("/{entry_id}", response_model=KnowledgeEntryOut)
def edit_knowledge_entry(
    entry_id: int,
    payload: KnowledgeEntryUpdate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    entry = update_knowledge_entry(db, entry_id, payload)
    if not entry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found.")
    log_activity(
        db=db,
        event_type="knowledge_updated",
        entity_type="knowledge",
        entity_id=str(entry.id),
        description=f"Knowledge entry updated: {entry.title} (active={entry.is_active})",
    )
    db.commit()
    return KnowledgeEntryOut.model_validate(entry)


@router.delete("/{entry_id}", status_code=204)
def remove_knowledge_entry(
    entry_id: int,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    deleted = delete_knowledge_entry(db, entry_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge entry not found.")
    log_activity(
        db=db,
        event_type="knowledge_deleted",
        entity_type="knowledge",
        entity_id=str(entry_id),
        description=f"Knowledge entry #{entry_id} deleted",
    )
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
