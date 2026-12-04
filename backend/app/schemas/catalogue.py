"""Pydantic schemas for Courses, Categories, Career Pathways, Internships, Business Services, and Search."""

from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class CategoryOut(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    icon: str
    display_order: int
    course_count: int = 0

    model_config = {"from_attributes": True}


class CategoryCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=100)
    name: str = Field(..., min_length=2, max_length=120)
    description: str = Field(..., min_length=5, max_length=1000)
    icon: str = Field(default="Layers", max_length=50)
    display_order: int = 0


class CourseModuleIn(BaseModel):
    order_index: int = 1
    title: str = Field(..., min_length=2, max_length=200)
    description: str = ""
    topics: List[str] = Field(default_factory=list)
    outcomes: List[str] = Field(default_factory=list)
    duration_label: Optional[str] = None


class CourseModuleOut(CourseModuleIn):
    id: int
    model_config = {"from_attributes": True}


class FAQOut(BaseModel):
    id: int
    course_id: Optional[int] = None
    question: str
    answer: str
    order_index: int
    is_active: bool

    model_config = {"from_attributes": True}


class FAQCreate(BaseModel):
    course_id: Optional[int] = None
    question: str = Field(..., min_length=5, max_length=350)
    answer: str = Field(..., min_length=5, max_length=3000)
    order_index: int = 0
    is_active: bool = True


class CourseListItem(BaseModel):
    id: int
    slug: str
    title: str
    subtitle: str
    description: str
    category_id: int
    category_name: str = ""
    category_slug: str = ""
    difficulty: str
    program_type: str
    learning_format: str
    duration_label: Optional[str] = None
    skills: List[str] = []
    thumbnail_url: Optional[str] = None
    status: str
    is_featured: bool
    created_at: datetime


class CourseDetailOut(CourseListItem):
    languages: List[str] = ["English"]
    prerequisites: List[str] = []
    learning_outcomes: List[str] = []
    practical_projects: List[str] = []
    suitable_audience: str = ""
    modules: List[CourseModuleOut] = []
    faqs: List[FAQOut] = []
    related_courses: List[CourseListItem] = []
    related_pathways: List["CareerPathwaySummaryOut"] = []


class CourseCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=150)
    title: str = Field(..., min_length=2, max_length=200)
    subtitle: str = Field(default="", max_length=300)
    description: str = Field(..., min_length=10, max_length=5000)
    category_id: int
    difficulty: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"
    program_type: str = Field(default="Certificate Course", max_length=60)
    learning_format: str = Field(default="Instructor-Led & Guided", max_length=60)
    duration_label: Optional[str] = Field(default=None, max_length=80)
    languages: List[str] = Field(default_factory=lambda: ["English"])
    skills: List[str] = Field(default_factory=list)
    prerequisites: List[str] = Field(default_factory=list)
    learning_outcomes: List[str] = Field(default_factory=list)
    practical_projects: List[str] = Field(default_factory=list)
    suitable_audience: str = Field(default="", max_length=300)
    thumbnail_url: Optional[str] = Field(default=None, max_length=500)
    status: Literal["draft", "published", "archived"] = "published"
    is_featured: bool = False
    modules: List[CourseModuleIn] = Field(default_factory=list)


class CourseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    subtitle: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, min_length=10, max_length=5000)
    category_id: Optional[int] = None
    difficulty: Optional[Literal["Beginner", "Intermediate", "Advanced"]] = None
    program_type: Optional[str] = None
    learning_format: Optional[str] = None
    duration_label: Optional[str] = None
    skills: Optional[List[str]] = None
    prerequisites: Optional[List[str]] = None
    learning_outcomes: Optional[List[str]] = None
    practical_projects: Optional[List[str]] = None
    suitable_audience: Optional[str] = None
    thumbnail_url: Optional[str] = None
    status: Optional[Literal["draft", "published", "archived"]] = None
    is_featured: Optional[bool] = None
    modules: Optional[List[CourseModuleIn]] = None


class PaginatedCoursesResponse(BaseModel):
    items: List[CourseListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


class CareerPathwayStepOut(BaseModel):
    id: int
    step_order: int
    title: str
    description: str
    course_id: Optional[int] = None
    course_slug: Optional[str] = None
    course_title: Optional[str] = None


class CareerPathwaySummaryOut(BaseModel):
    id: int
    slug: str
    title: str
    description: str
    required_skills: List[str] = []
    status: str
    step_count: int = 0


class CareerPathwayDetailOut(CareerPathwaySummaryOut):
    prerequisites: List[str] = []
    suggested_projects: List[str] = []
    steps: List[CareerPathwayStepOut] = []


class CareerPathwayStepIn(BaseModel):
    step_order: int = 1
    title: str = Field(..., min_length=2, max_length=180)
    description: str = ""
    course_id: Optional[int] = None


class CareerPathwayCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=2, max_length=180)
    description: str = Field(..., min_length=10, max_length=3000)
    required_skills: List[str] = Field(default_factory=list)
    prerequisites: List[str] = Field(default_factory=list)
    suggested_projects: List[str] = Field(default_factory=list)
    status: Literal["draft", "published", "archived"] = "published"
    steps: List[CareerPathwayStepIn] = Field(default_factory=list)


class InternshipOut(BaseModel):
    id: int
    slug: str
    title: str
    track_name: str
    description: str
    required_skills: List[str] = []
    learning_objectives: List[str] = []
    project_work: str
    duration_label: Optional[str] = None
    mode: Optional[str] = None
    selection_info: Optional[str] = None
    status: str

    model_config = {"from_attributes": True}


class InternshipCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=2, max_length=180)
    track_name: str = Field(..., min_length=2, max_length=120)
    description: str = Field(..., min_length=10, max_length=3000)
    required_skills: List[str] = Field(default_factory=list)
    learning_objectives: List[str] = Field(default_factory=list)
    project_work: str = ""
    duration_label: Optional[str] = None
    mode: Optional[str] = None
    selection_info: Optional[str] = None
    status: Literal["draft", "published", "archived"] = "published"


class BusinessServiceOut(BaseModel):
    id: int
    slug: str
    title: str
    summary: str
    problem_statement: str
    proposed_solution: str
    workflow_explanation: str
    intended_benefits: List[str] = []
    use_cases: List[str] = []
    status: str

    model_config = {"from_attributes": True}


class BusinessServiceCreate(BaseModel):
    slug: str = Field(..., min_length=2, max_length=120)
    title: str = Field(..., min_length=2, max_length=180)
    summary: str = Field(..., min_length=10, max_length=1000)
    problem_statement: str = ""
    proposed_solution: str = ""
    workflow_explanation: str = ""
    intended_benefits: List[str] = Field(default_factory=list)
    use_cases: List[str] = Field(default_factory=list)
    status: Literal["draft", "published", "archived"] = "published"


class CourseCompareRequest(BaseModel):
    course_ids: List[int] = Field(..., min_length=2, max_length=3)
    include_ai_summary: bool = False


class CourseCompareResponse(BaseModel):
    courses: List[CourseDetailOut]
    ai_comparison: Optional[str] = None


class SearchResultItem(BaseModel):
    entity_type: Literal["course", "pathway", "internship", "business_service", "category"]
    id: int
    slug: str
    title: str
    subtitle: str
    category: Optional[str] = None
    difficulty: Optional[str] = None


class GlobalSearchResponse(BaseModel):
    query: str
    interpreted_hint: Optional[str] = None
    total: int
    courses: List[CourseListItem]
    pathways: List[CareerPathwaySummaryOut]
    internships: List[InternshipOut]
    business_services: List[BusinessServiceOut]


class CourseRecommendationOut(BaseModel):
    id: int
    slug: str
    title: str
    category_name: str
    difficulty: str
    reason: str
