"""Admin Catalogue & Content Management routes."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models.admin import Administrator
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
from app.schemas.catalogue import (
    BusinessServiceCreate,
    BusinessServiceOut,
    CareerPathwayCreate,
    CareerPathwaySummaryOut,
    CategoryCreate,
    CategoryOut,
    CourseCreate,
    CourseListItem,
    CourseUpdate,
    FAQCreate,
    FAQOut,
    InternshipCreate,
    InternshipOut,
)
from app.services.auth_service import get_current_admin
from app.services.automation_service import log_activity
from app.services.catalogue_service import get_categories_with_counts, list_courses_filtered

router = APIRouter(prefix="/api/admin/catalogue", tags=["Admin Catalogue"])


# --- Categories ---
@router.get("/categories", response_model=List[CategoryOut])
def admin_list_categories(
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    return get_categories_with_counts(db)


@router.post("/categories", response_model=CategoryOut, status_code=201)
def admin_create_category(
    payload: CategoryCreate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    if db.query(Category).filter(Category.slug == payload.slug).first():
        raise HTTPException(status_code=409, detail="Category slug already exists.")
    cat = Category(**payload.model_dump())
    db.add(cat)
    log_activity(db, "category_created", "category", payload.slug, f"Created category: {payload.name}")
    db.commit()
    db.refresh(cat)
    return CategoryOut(
        id=cat.id,
        slug=cat.slug,
        name=cat.name,
        description=cat.description,
        icon=cat.icon,
        display_order=cat.display_order,
        course_count=0,
    )


# --- Courses ---
@router.get("/courses", response_model=List[CourseListItem])
def admin_list_courses(
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    items, _ = list_courses_filtered(db, include_non_published=True, page=1, page_size=100)
    return items


@router.post("/courses", response_model=CourseListItem, status_code=201)
def admin_create_course(
    payload: CourseCreate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    if db.query(Course).filter(Course.slug == payload.slug).first():
        raise HTTPException(status_code=409, detail="Course slug already exists.")
    cat = db.query(Category).filter(Category.id == payload.category_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found.")

    data = payload.model_dump(exclude={"modules"})
    course = Course(**data)
    db.add(course)
    db.flush()

    for m in payload.modules:
        db.add(CourseModule(course_id=course.id, **m.model_dump()))

    log_activity(db, "course_created", "course", course.slug, f"Created course: {course.title}")
    db.commit()
    db.refresh(course)
    return CourseListItem(
        id=course.id,
        slug=course.slug,
        title=course.title,
        subtitle=course.subtitle,
        description=course.description,
        category_id=course.category_id,
        category_name=cat.name,
        category_slug=cat.slug,
        difficulty=course.difficulty,
        program_type=course.program_type,
        learning_format=course.learning_format,
        duration_label=course.duration_label,
        skills=course.skills or [],
        thumbnail_url=course.thumbnail_url,
        status=course.status,
        is_featured=course.is_featured,
        created_at=course.created_at,
    )


@router.patch("/courses/{course_id}", response_model=CourseListItem)
def admin_update_course(
    course_id: int,
    payload: CourseUpdate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    course = (
        db.query(Course)
        .options(joinedload(Course.category), joinedload(Course.modules))
        .filter(Course.id == course_id)
        .first()
    )
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")

    update_data = payload.model_dump(exclude_unset=True, exclude={"modules"})
    for field, val in update_data.items():
        setattr(course, field, val)

    if payload.modules is not None:
        course.modules.clear()
        db.flush()
        for m in payload.modules:
            course.modules.append(CourseModule(course_id=course.id, **m.model_dump()))

    log_activity(
        db,
        "course_updated",
        "course",
        course.slug,
        f"Updated course: {course.title} (status={course.status}, featured={course.is_featured})",
    )
    db.commit()
    db.refresh(course)
    return CourseListItem(
        id=course.id,
        slug=course.slug,
        title=course.title,
        subtitle=course.subtitle,
        description=course.description,
        category_id=course.category_id,
        category_name=course.category.name if course.category else "",
        category_slug=course.category.slug if course.category else "",
        difficulty=course.difficulty,
        program_type=course.program_type,
        learning_format=course.learning_format,
        duration_label=course.duration_label,
        skills=course.skills or [],
        thumbnail_url=course.thumbnail_url,
        status=course.status,
        is_featured=course.is_featured,
        created_at=course.created_at,
    )


@router.delete("/courses/{course_id}", status_code=204)
def admin_delete_course(
    course_id: int,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found.")
    slug = course.slug
    db.delete(course)
    log_activity(db, "course_deleted", "course", slug, f"Deleted course: {slug}")
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --- Career Pathways ---
@router.get("/career-pathways", response_model=List[CareerPathwaySummaryOut])
def admin_list_pathways(
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    rows = db.query(CareerPathway).options(joinedload(CareerPathway.steps)).all()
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
        for p in rows
    ]


@router.post("/career-pathways", response_model=CareerPathwaySummaryOut, status_code=201)
def admin_create_pathway(
    payload: CareerPathwayCreate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    if db.query(CareerPathway).filter(CareerPathway.slug == payload.slug).first():
        raise HTTPException(status_code=409, detail="Pathway slug already exists.")
    pathway = CareerPathway(**payload.model_dump(exclude={"steps"}))
    db.add(pathway)
    db.flush()
    for st in payload.steps:
        db.add(CareerPathwayStep(pathway_id=pathway.id, **st.model_dump()))
    log_activity(db, "pathway_created", "career_pathway", pathway.slug, f"Created pathway: {pathway.title}")
    db.commit()
    db.refresh(pathway)
    return CareerPathwaySummaryOut(
        id=pathway.id,
        slug=pathway.slug,
        title=pathway.title,
        description=pathway.description,
        required_skills=pathway.required_skills or [],
        status=pathway.status,
        step_count=len(pathway.steps),
    )


# --- Internships & Business Services & FAQs ---
@router.get("/internships", response_model=List[InternshipOut])
def admin_list_internships(
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    return db.query(InternshipTrack).order_by(InternshipTrack.id.asc()).all()


@router.post("/internships", response_model=InternshipOut, status_code=201)
def admin_create_internship(
    payload: InternshipCreate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    if db.query(InternshipTrack).filter(InternshipTrack.slug == payload.slug).first():
        raise HTTPException(status_code=409, detail="Internship slug already exists.")
    item = InternshipTrack(**payload.model_dump())
    db.add(item)
    log_activity(db, "internship_created", "internship", item.slug, f"Created internship track: {item.title}")
    db.commit()
    db.refresh(item)
    return item


@router.get("/business-services", response_model=List[BusinessServiceOut])
def admin_list_business_services(
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    return db.query(BusinessService).order_by(BusinessService.id.asc()).all()


@router.post("/business-services", response_model=BusinessServiceOut, status_code=201)
def admin_create_business_service(
    payload: BusinessServiceCreate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    if db.query(BusinessService).filter(BusinessService.slug == payload.slug).first():
        raise HTTPException(status_code=409, detail="Service slug already exists.")
    item = BusinessService(**payload.model_dump())
    db.add(item)
    log_activity(db, "service_created", "business_service", item.slug, f"Created business service: {item.title}")
    db.commit()
    db.refresh(item)
    return item


@router.get("/faqs", response_model=List[FAQOut])
def admin_list_faqs(
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    return db.query(CourseFAQ).order_by(CourseFAQ.order_index.asc(), CourseFAQ.id.asc()).all()


@router.post("/faqs", response_model=FAQOut, status_code=201)
def admin_create_faq(
    payload: FAQCreate,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    item = CourseFAQ(**payload.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/faqs/{faq_id}", status_code=204)
def admin_delete_faq(
    faq_id: int,
    db: Session = Depends(get_db),
    _: Administrator = Depends(get_current_admin),
):
    item = db.query(CourseFAQ).filter(CourseFAQ.id == faq_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="FAQ not found.")
    db.delete(item)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
