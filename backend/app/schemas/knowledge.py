"""Pydantic schemas for Knowledge Base management."""

from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class KnowledgeEntryCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=80)
    content: str = Field(..., min_length=10, max_length=5000)
    keywords: List[str] = Field(default_factory=list)
    is_active: bool = True

    @field_validator("title", "category", "content")
    @classmethod
    def strip_text(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty.")
        return cleaned

    @field_validator("keywords")
    @classmethod
    def clean_keywords(cls, v: List[str]) -> List[str]:
        return [k.strip().lower() for k in v if k.strip()]


class KnowledgeEntryUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    category: Optional[str] = Field(default=None, min_length=2, max_length=80)
    content: Optional[str] = Field(default=None, min_length=10, max_length=5000)
    keywords: Optional[List[str]] = None
    is_active: Optional[bool] = None


class KnowledgeEntryOut(BaseModel):
    id: int
    title: str
    category: str
    content: str
    keywords: List[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
