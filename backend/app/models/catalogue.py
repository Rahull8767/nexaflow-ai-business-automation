"""Normalized catalogue ORM models: categories, courses, modules, FAQs, pathways, internships, services."""

from datetime import datetime
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base, utc_now


class Category(Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    icon: Mapped[str] = mapped_column(String(50), nullable=False, default="Layers")
    display_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    courses: Mapped[List["Course"]] = relationship("Course", back_populates="category")


class Course(Base):
    __tablename__ = "courses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(150), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    subtitle: Mapped[str] = mapped_column(String(300), nullable=False, default="")
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("categories.id", ondelete="RESTRICT"), nullable=False, index=True
    )
    difficulty: Mapped[str] = mapped_column(String(40), nullable=False, default="Beginner", index=True)
    program_type: Mapped[str] = mapped_column(String(60), nullable=False, default="Certificate Course")
    learning_format: Mapped[str] = mapped_column(String(60), nullable=False, default="Instructor-Led & Guided")
    duration_label: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    languages: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=lambda: ["English"])
    skills: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    prerequisites: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    learning_outcomes: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    practical_projects: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    suitable_audience: Mapped[str] = mapped_column(String(300), nullable=False, default="")
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="published", index=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    category: Mapped["Category"] = relationship("Category", back_populates="courses")
    modules: Mapped[List["CourseModule"]] = relationship(
        "CourseModule",
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="CourseModule.order_index.asc()",
    )
    faqs: Mapped[List["CourseFAQ"]] = relationship(
        "CourseFAQ",
        back_populates="course",
        cascade="all, delete-orphan",
        order_by="CourseFAQ.order_index.asc()",
    )


class CourseModule(Base):
    __tablename__ = "course_modules"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    course_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_index: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    topics: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    outcomes: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    duration_label: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)

    course: Mapped["Course"] = relationship("Course", back_populates="modules")


class CourseFAQ(Base):
    __tablename__ = "course_faqs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    course_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("courses.id", ondelete="CASCADE"), nullable=True, index=True
    )
    question: Mapped[str] = mapped_column(String(350), nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    course: Mapped[Optional["Course"]] = relationship("Course", back_populates="faqs")


class CareerPathway(Base):
    __tablename__ = "career_pathways"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    required_skills: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    prerequisites: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    suggested_projects: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="published", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    steps: Mapped[List["CareerPathwayStep"]] = relationship(
        "CareerPathwayStep",
        back_populates="pathway",
        cascade="all, delete-orphan",
        order_by="CareerPathwayStep.step_order.asc()",
    )


class CareerPathwayStep(Base):
    __tablename__ = "career_pathway_steps"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    pathway_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("career_pathways.id", ondelete="CASCADE"), nullable=False, index=True
    )
    step_order: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    course_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("courses.id", ondelete="SET NULL"), nullable=True
    )

    pathway: Mapped["CareerPathway"] = relationship("CareerPathway", back_populates="steps")
    course: Mapped[Optional["Course"]] = relationship("Course")


class InternshipTrack(Base):
    __tablename__ = "internships"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    track_name: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    required_skills: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    learning_objectives: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    project_work: Mapped[str] = mapped_column(Text, nullable=False, default="")
    duration_label: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    mode: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    selection_info: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="published", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )


class BusinessService(Base):
    __tablename__ = "business_services"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(180), nullable=False)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    problem_statement: Mapped[str] = mapped_column(Text, nullable=False, default="")
    proposed_solution: Mapped[str] = mapped_column(Text, nullable=False, default="")
    workflow_explanation: Mapped[str] = mapped_column(Text, nullable=False, default="")
    intended_benefits: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    use_cases: Mapped[List[str]] = mapped_column(JSON, nullable=False, default=list)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="published", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )
