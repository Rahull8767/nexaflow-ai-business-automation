"""Public Catalogue, Search, Career Pathways, Internships, Business Services, and Comparison routes."""

import math
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.catalogue import (
    BusinessService,
    CareerPathway,
    Course,
    CourseFAQ,
    InternshipTrack,
)
from app.schemas.catalogue import (
    BusinessServiceOut,
    CareerPathwayDetailOut,
    CareerPathwaySummaryOut,
    CategoryOut,
    CourseCompareRequest,
    CourseCompareResponse,
    CourseDetailOut,
    FAQOut,
    GlobalSearchResponse,
    InternshipOut,
    PaginatedCoursesResponse,
)
from app.services.ai_service import compare_courses_with_ai
from app.services.catalogue_service import (
    get_categories_with_counts,
    get_course_detail_by_slug,
    get_pathway_detail,
    list_courses_filtered,
    search_all_entities,
)

router = APIRouter(prefix="/api", tags=["Public Catalogue"])


@router.get("/categories", response_model=List[CategoryOut])
def list_categories(db: Session = Depends(get_db)):
    return get_categories_with_counts(db)


@router.get("/courses", response_model=PaginatedCoursesResponse)
def list_courses(
    category: Optional[str] = Query(default=None),
    difficulty: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    program_type: Optional[str] = Query(default=None),
    learning_format: Optional[str] = Query(default=None),
    featured: Optional[bool] = Query(default=None),
    q: Optional[str] = Query(default=None),
    sort: str = Query(default="relevance", pattern="^(relevance|recent|alpha)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
):
    items, total = list_courses_filtered(
        db=db,
        category_slug=category,
        difficulty=difficulty,
        skill=skill,
        program_type=program_type,
        learning_format=learning_format,
        featured=featured,
        q=q,
        sort=sort,
        page=page,
        page_size=page_size,
    )
    return PaginatedCoursesResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=max(1, math.ceil(total / page_size)),
    )


@router.post("/courses/compare", response_model=CourseCompareResponse)
def compare_courses(payload: CourseCompareRequest, db: Session = Depends(get_db)):
    courses = (
        db.query(Course)
        .options(
            joinedload(Course.category),
            joinedload(Course.modules),
            joinedload(Course.faqs),
        )
        .filter(Course.id.in_(payload.course_ids), Course.status == "published")
        .all()
    )
    if len(courses) < 2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please select at least 2 published courses to compare.",
        )

    details: List[CourseDetailOut] = []
    for c in courses:
        detail = get_course_detail_by_slug(db, c.slug)
        if detail:
            details.append(detail)

    ai_text = compare_courses_with_ai(courses) if payload.include_ai_summary else None
    return CourseCompareResponse(courses=details, ai_comparison=ai_text)


@router.get("/courses/{slug}", response_model=CourseDetailOut)
def get_course_detail(slug: str, db: Session = Depends(get_db)):
    detail = get_course_detail_by_slug(db, slug)
    if not detail:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")
    return detail


@router.get("/search", response_model=GlobalSearchResponse)
def global_search(q: str = Query(default="", max_length=200), db: Session = Depends(get_db)):
    return search_all_entities(db, q)


@router.get("/search/suggestions")
def search_suggestions(q: str = Query(default="", max_length=120), db: Session = Depends(get_db)):
    cleaned = q.strip().lower()
    if len(cleaned) < 2:
        return {"suggestions": []}

    suggestions = []
    courses = (
        db.query(Course)
        .options(joinedload(Course.category))
        .filter(Course.status == "published")
        .all()
    )
    for c in courses:
        if cleaned in c.title.lower() or any(cleaned in s.lower() for s in (c.skills or [])):
            suggestions.append(
                {
                    "type": "course",
                    "title": c.title,
                    "subtitle": c.category.name if c.category else c.difficulty,
                    "url": f"/courses/{c.slug}",
                }
            )

    for cat in get_categories_with_counts(db):
        if cleaned in cat.name.lower():
            suggestions.append(
                {
                    "type": "category",
                    "title": cat.name,
                    "subtitle": f"{cat.course_count} courses",
                    "url": f"/categories/{cat.slug}",
                }
            )

    for p in db.query(CareerPathway).filter(CareerPathway.status == "published").all():
        if cleaned in p.title.lower():
            suggestions.append(
                {
                    "type": "pathway",
                    "title": p.title,
                    "subtitle": "Career Pathway",
                    "url": f"/career-pathways/{p.slug}",
                }
            )

    for i in db.query(InternshipTrack).filter(InternshipTrack.status == "published").all():
        if cleaned in i.title.lower() or cleaned in i.track_name.lower():
            suggestions.append(
                {
                    "type": "internship",
                    "title": i.title,
                    "subtitle": "Demonstration Internship Track",
                    "url": f"/internships/{i.slug}",
                }
            )

    for b in db.query(BusinessService).filter(BusinessService.status == "published").all():
        if cleaned in b.title.lower():
            suggestions.append(
                {
                    "type": "business",
                    "title": b.title,
                    "subtitle": "Business Solution",
                    "url": f"/business/{b.slug}",
                }
            )

    return {"suggestions": suggestions[:8]}


@router.get("/career-pathways", response_model=List[CareerPathwaySummaryOut])
def list_career_pathways(db: Session = Depends(get_db)):
    pathways = (
        db.query(CareerPathway)
        .options(joinedload(CareerPathway.steps))
        .filter(CareerPathway.status == "published")
        .order_by(CareerPathway.id.asc())
        .all()
    )
    return [
        CareerPathwaySummaryOut(
            id=p.id,
            slug=p.slug,
            title=p.title,
            description=p.description,
            required_skills=p.required_skills or [],
            status=p.status,
            step_count=len(p.steps),
        )
        for p in pathways
    ]


@router.get("/career-pathways/{slug}", response_model=CareerPathwayDetailOut)
def get_career_pathway_detail(slug: str, db: Session = Depends(get_db)):
    detail = get_pathway_detail(db, slug)
    if not detail:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Career pathway not found.")
    return detail


@router.get("/internships", response_model=List[InternshipOut])
def list_internships(db: Session = Depends(get_db)):
    return (
        db.query(InternshipTrack)
        .filter(InternshipTrack.status == "published")
        .order_by(InternshipTrack.id.asc())
        .all()
    )


@router.get("/internships/{slug}", response_model=InternshipOut)
def get_internship_detail(slug: str, db: Session = Depends(get_db)):
    item = (
        db.query(InternshipTrack)
        .filter(InternshipTrack.slug == slug, InternshipTrack.status == "published")
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Internship track not found.")
    return item


@router.get("/business-services", response_model=List[BusinessServiceOut])
def list_business_services(db: Session = Depends(get_db)):
    return (
        db.query(BusinessService)
        .filter(BusinessService.status == "published")
        .order_by(BusinessService.id.asc())
        .all()
    )


@router.get("/business-services/{slug}", response_model=BusinessServiceOut)
def get_business_service_detail(slug: str, db: Session = Depends(get_db)):
    item = (
        db.query(BusinessService)
        .filter(BusinessService.slug == slug, BusinessService.status == "published")
        .first()
    )
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Business service not found.")
    return item


@router.get("/faqs", response_model=List[FAQOut])
def list_global_faqs(db: Session = Depends(get_db)):
    return (
        db.query(CourseFAQ)
        .filter(CourseFAQ.course_id.is_(None), CourseFAQ.is_active.is_(True))
        .order_by(CourseFAQ.order_index.asc(), CourseFAQ.id.asc())
        .all()
    )
