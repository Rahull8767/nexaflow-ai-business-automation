"""Catalogue seeding, retrieval, filtering, search, and comparison services."""

from typing import Dict, List, Optional, Tuple

from sqlalchemy import asc, desc
from sqlalchemy.orm import Session, joinedload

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
    CareerPathwayDetailOut,
    CareerPathwayStepOut,
    CareerPathwaySummaryOut,
    CategoryOut,
    CourseDetailOut,
    CourseListItem,
    FAQOut,
    InternshipOut,
    BusinessServiceOut,
)


def _course_to_list_item(course: Course) -> CourseListItem:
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


def get_categories_with_counts(db: Session) -> List[CategoryOut]:
    categories = db.query(Category).order_by(Category.display_order.asc(), Category.id.asc()).all()
    published_courses = db.query(Course).filter(Course.status == "published").all()
    counts: Dict[int, int] = {}
    for c in published_courses:
        counts[c.category_id] = counts.get(c.category_id, 0) + 1

    return [
        CategoryOut(
            id=cat.id,
            slug=cat.slug,
            name=cat.name,
            description=cat.description,
            icon=cat.icon,
            display_order=cat.display_order,
            course_count=counts.get(cat.id, 0),
        )
        for cat in categories
    ]


def list_courses_filtered(
    db: Session,
    category_slug: Optional[str] = None,
    difficulty: Optional[str] = None,
    skill: Optional[str] = None,
    program_type: Optional[str] = None,
    learning_format: Optional[str] = None,
    featured: Optional[bool] = None,
    q: Optional[str] = None,
    sort: str = "relevance",
    include_non_published: bool = False,
    page: int = 1,
    page_size: int = 12,
) -> Tuple[List[CourseListItem], int]:
    query = db.query(Course).options(joinedload(Course.category))
    if not include_non_published:
        query = query.filter(Course.status == "published")
    if category_slug:
        query = query.join(Category).filter(Category.slug == category_slug)
    if difficulty:
        query = query.filter(Course.difficulty == difficulty)
    if program_type:
        query = query.filter(Course.program_type == program_type)
    if learning_format:
        query = query.filter(Course.learning_format == learning_format)
    if featured is not None:
        query = query.filter(Course.is_featured.is_(featured))

    if sort == "alpha":
        query = query.order_by(asc(Course.title))
    elif sort == "recent":
        query = query.order_by(desc(Course.created_at))
    else:
        query = query.order_by(desc(Course.is_featured), asc(Course.id))

    all_rows = query.all()

    if skill:
        skill_lower = skill.strip().lower()
        all_rows = [
            c
            for c in all_rows
            if any(skill_lower in s.lower() for s in (c.skills or []))
        ]

    if q and q.strip():
        terms = [t for t in q.strip().lower().split() if len(t) >= 2]
        # Deterministic natural-language beginner hint
        wants_beginner = any(w in q.lower() for w in ("no experience", "beginner", "start", "scratch"))

        def _score_course(c: Course) -> int:
            haystack = " ".join(
                [
                    c.title,
                    c.subtitle,
                    c.description,
                    c.category.name if c.category else "",
                    " ".join(c.skills or []),
                ]
            ).lower()
            score = 0
            for t in terms:
                if t in c.title.lower():
                    score += 5
                elif t in haystack:
                    score += 2
            if wants_beginner and c.difficulty == "Beginner":
                score += 4
            return score

        scored = [(c, _score_course(c)) for c in all_rows]
        scored = [pair for pair in scored if pair[1] > 0]
        if sort == "relevance":
            scored.sort(key=lambda pair: pair[1], reverse=True)
        all_rows = [pair[0] for pair in scored]

    total = len(all_rows)
    sliced = all_rows[(page - 1) * page_size : page * page_size]
    return [_course_to_list_item(c) for c in sliced], total


def get_course_detail_by_slug(db: Session, slug: str) -> Optional[CourseDetailOut]:
    course = (
        db.query(Course)
        .options(
            joinedload(Course.category),
            joinedload(Course.modules),
            joinedload(Course.faqs),
        )
        .filter(Course.slug == slug, Course.status == "published")
        .first()
    )
    if not course:
        return None

    related = (
        db.query(Course)
        .options(joinedload(Course.category))
        .filter(
            Course.category_id == course.category_id,
            Course.id != course.id,
            Course.status == "published",
        )
        .limit(3)
        .all()
    )

    pathway_steps = (
        db.query(CareerPathwayStep)
        .options(joinedload(CareerPathwayStep.pathway))
        .filter(CareerPathwayStep.course_id == course.id)
        .all()
    )
    seen_pathways: Dict[int, CareerPathwaySummaryOut] = {}
    for st in pathway_steps:
        p = st.pathway
        if p and p.status == "published" and p.id not in seen_pathways:
            seen_pathways[p.id] = CareerPathwaySummaryOut(
                id=p.id,
                slug=p.slug,
                title=p.title,
                description=p.description,
                required_skills=p.required_skills or [],
                status=p.status,
                step_count=len(p.steps),
            )

    base = _course_to_list_item(course)
    return CourseDetailOut(
        **base.model_dump(),
        languages=course.languages or ["English"],
        prerequisites=course.prerequisites or [],
        learning_outcomes=course.learning_outcomes or [],
        practical_projects=course.practical_projects or [],
        suitable_audience=course.suitable_audience or "",
        modules=[m for m in course.modules],
        faqs=[FAQOut.model_validate(f) for f in course.faqs if f.is_active],
        related_courses=[_course_to_list_item(r) for r in related],
        related_pathways=list(seen_pathways.values()),
    )


def get_pathway_detail(db: Session, slug: str) -> Optional[CareerPathwayDetailOut]:
    p = (
        db.query(CareerPathway)
        .options(joinedload(CareerPathway.steps).joinedload(CareerPathwayStep.course))
        .filter(CareerPathway.slug == slug, CareerPathway.status == "published")
        .first()
    )
    if not p:
        return None

    steps_out = []
    for st in p.steps:
        linked_course = st.course if (st.course and st.course.status == "published") else None
        steps_out.append(
            CareerPathwayStepOut(
                id=st.id,
                step_order=st.step_order,
                title=st.title,
                description=st.description,
                course_id=linked_course.id if linked_course else None,
                course_slug=linked_course.slug if linked_course else None,
                course_title=linked_course.title if linked_course else None,
            )
        )

    return CareerPathwayDetailOut(
        id=p.id,
        slug=p.slug,
        title=p.title,
        description=p.description,
        required_skills=p.required_skills or [],
        prerequisites=p.prerequisites or [],
        suggested_projects=p.suggested_projects or [],
        status=p.status,
        step_count=len(steps_out),
        steps=steps_out,
    )


def search_all_entities(db: Session, q: str) -> dict:
    cleaned = q.strip()
    courses, _ = list_courses_filtered(db, q=cleaned, sort="relevance", page=1, page_size=12)

    q_lower = cleaned.lower()
    wants_beginner = any(w in q_lower for w in ("no experience", "beginner", "start", "scratch"))
    interpreted_hint = (
        "Showing beginner-friendly foundation courses and pathways based on your query."
        if wants_beginner
        else None
    )

    pathways = db.query(CareerPathway).filter(CareerPathway.status == "published").all()
    matched_pathways = [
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
        if not cleaned
        or q_lower in p.title.lower()
        or q_lower in p.description.lower()
        or any(q_lower in s.lower() for s in (p.required_skills or []))
    ]

    internships = db.query(InternshipTrack).filter(InternshipTrack.status == "published").all()
    matched_internships = [
        InternshipOut.model_validate(i)
        for i in internships
        if not cleaned
        or q_lower in i.title.lower()
        or q_lower in i.track_name.lower()
        or q_lower in i.description.lower()
        or any(q_lower in s.lower() for s in (i.required_skills or []))
    ]

    services = db.query(BusinessService).filter(BusinessService.status == "published").all()
    matched_services = [
        BusinessServiceOut.model_validate(s)
        for s in services
        if not cleaned
        or q_lower in s.title.lower()
        or q_lower in s.summary.lower()
        or q_lower in s.proposed_solution.lower()
    ]

    return {
        "query": cleaned,
        "interpreted_hint": interpreted_hint,
        "total": len(courses) + len(matched_pathways) + len(matched_internships) + len(matched_services),
        "courses": courses,
        "pathways": matched_pathways,
        "internships": matched_internships,
        "business_services": matched_services,
    }


def seed_catalogue_data(db: Session) -> int:
    """Seed demonstration categories, 15 courses, 6 career pathways, 5 internships, 7 business services, and FAQs."""
    if db.query(Category).count() > 0:
        return 0

    categories_data = [
        {
            "slug": "artificial-intelligence",
            "name": "Artificial Intelligence",
            "description": "Foundations of machine learning, generative AI, prompt engineering, and LLM application design.",
            "icon": "Sparkles",
            "display_order": 1,
        },
        {
            "slug": "programming",
            "name": "Programming",
            "description": "Core programming fundamentals, Python automation scripting, and problem solving.",
            "icon": "Terminal",
            "display_order": 2,
        },
        {
            "slug": "web-development",
            "name": "Web Development",
            "description": "Modern frontend interfaces with React & TypeScript and scalable REST APIs with FastAPI.",
            "icon": "Code2",
            "display_order": 3,
        },
        {
            "slug": "industrial-iot",
            "name": "Industrial IoT",
            "description": "Embedded sensors, ESP32 telemetry, MQTT messaging, and real-time industrial monitoring.",
            "icon": "Cpu",
            "display_order": 4,
        },
        {
            "slug": "data-and-cloud",
            "name": "Data & Cloud",
            "description": "Relational databases, SQL querying, Python data analysis, and cloud deployment workflows.",
            "icon": "Database",
            "display_order": 5,
        },
        {
            "slug": "business-automation",
            "name": "Business Automation",
            "description": "Designing lead capture pipelines, CRM integrations, and AI-assisted business workflows.",
            "icon": "Workflow",
            "display_order": 6,
        },
    ]

    cat_by_slug: Dict[str, Category] = {}
    for c_data in categories_data:
        cat = Category(**c_data)
        db.add(cat)
        db.flush()
        cat_by_slug[cat.slug] = cat

    courses_seed = [
        {
            "slug": "ai-machine-learning-fundamentals",
            "title": "AI and Machine Learning Fundamentals",
            "subtitle": "Demonstration Course • Build core ML intuition from data preparation to model evaluation",
            "description": "A structured introduction to supervised and unsupervised learning, feature engineering, model evaluation metrics, and practical Python ML workflows.",
            "category": "artificial-intelligence",
            "difficulty": "Beginner",
            "program_type": "Certificate Course",
            "learning_format": "Instructor-Led & Hands-On",
            "skills": ["Machine Learning", "Python", "Scikit-Learn", "Model Evaluation"],
            "prerequisites": ["Basic familiarity with Python syntax"],
            "learning_outcomes": [
                "Understand regression, classification, and clustering workflows",
                "Prepare clean datasets and evaluate models without data leakage",
                "Build an end-to-end prediction prototype in Python",
            ],
            "practical_projects": ["Customer Enquiry Classification Prototype", "Housing Price Regression Pipeline"],
            "suitable_audience": "Students and aspiring AI engineers starting machine learning.",
            "is_featured": True,
            "modules": [
                ("Foundations of AI & ML", "Core concepts, datasets, and train/test splitting", ["Supervised vs Unsupervised", "Feature Preparation"]),
                ("Regression & Classification", "Linear models, trees, and evaluation metrics", ["Precision/Recall", "Cross-Validation"]),
                ("Capstone ML Mini-Project", "End-to-end model pipeline and documentation", ["Model Packaging", "Error Analysis"]),
            ],
        },
        {
            "slug": "generative-ai-llm-applications",
            "title": "Generative AI and LLM Applications",
            "subtitle": "Demonstration Course • Build grounded, structured AI assistants using Gemini APIs",
            "description": "Learn how to integrate Large Language Models into real web applications with structured JSON outputs, knowledge retrieval, and prompt injection defenses.",
            "category": "artificial-intelligence",
            "difficulty": "Intermediate",
            "program_type": "Specialization Track",
            "learning_format": "Project-Based Cohort",
            "skills": ["Google Gemini API", "Structured Outputs", "Knowledge Grounding", "FastAPI"],
            "prerequisites": ["Python Programming", "Basic REST API concepts"],
            "learning_outcomes": [
                "Design reliable system instructions and Pydantic-validated JSON schemas",
                "Implement keyword and context retrieval to reduce hallucinations",
                "Handle API rate limits, timeouts, and fallback states gracefully",
            ],
            "practical_projects": ["Knowledge-Grounded Business Assistant", "Automated Enquiry Summarizer"],
            "suitable_audience": "Developers and interns building production AI assistants.",
            "is_featured": True,
            "modules": [
                ("LLM Architecture & APIs", "Tokens, context windows, and Gemini SDK integration", ["google-genai SDK", "System Instructions"]),
                ("Structured Outputs & Grounding", "Enforcing schemas and injecting verified knowledge", ["Pydantic Schemas", "Citation Grounding"]),
                ("Safety & Reliability", "Prompt injection resistance and failure recovery", ["Action Allowlists", "Retry Backoff"]),
            ],
        },
        {
            "slug": "prompt-engineering-for-builders",
            "title": "Prompt Engineering",
            "subtitle": "Demonstration Course • Systematic prompting patterns for reliable reasoning and extraction",
            "description": "Master zero-shot, few-shot, role prompting, structured extraction, and evaluation techniques for consistent LLM outputs.",
            "category": "artificial-intelligence",
            "difficulty": "Beginner",
            "program_type": "Skill Workshop",
            "learning_format": "Self-Paced & Guided",
            "skills": ["Prompt Design", "Few-Shot Learning", "Structured Extraction"],
            "prerequisites": ["No prior AI background required"],
            "learning_outcomes": [
                "Write unambiguous system and task prompts",
                "Extract structured data from messy customer messages",
                "Evaluate prompt reliability against edge cases",
            ],
            "practical_projects": ["Intent Classification Prompt Suite"],
            "suitable_audience": "Beginners, analysts, and developers working with LLMs.",
            "is_featured": False,
            "modules": [
                ("Prompt Anatomy", "Role, context, constraints, and output formatting", ["Clarity Rules", "Few-Shot Examples"]),
                ("Evaluation & Guardrails", "Testing prompts against adversarial inputs", ["Edge Cases", "Injection Defense"]),
            ],
        },
        {
            "slug": "python-programming",
            "title": "Python Programming",
            "subtitle": "Demonstration Course • Learn Python from scratch with clean problem-solving habits",
            "description": "Build a rock-solid foundation in Python syntax, control flow, data structures, functions, file handling, and object-oriented programming.",
            "category": "programming",
            "difficulty": "Beginner",
            "program_type": "Certificate Course",
            "learning_format": "Instructor-Led & Hands-On",
            "skills": ["Python", "Data Structures", "OOP", "Problem Solving"],
            "prerequisites": ["No prior programming experience required"],
            "learning_outcomes": [
                "Write clean, modular Python scripts and functions",
                "Work confidently with lists, dictionaries, sets, and files",
                "Apply object-oriented design to small applications",
            ],
            "practical_projects": ["CLI Lead Tracker", "Automated CSV Report Cleaner"],
            "suitable_audience": "Complete beginners, students, and career switchers.",
            "is_featured": True,
            "modules": [
                ("Python Basics", "Variables, types, loops, and conditionals", ["Syntax", "Control Flow"]),
                ("Data Structures & Functions", "Lists, dicts, comprehensions, and modular code", ["Collections", "Error Handling"]),
                ("OOP & File Workflows", "Classes, modules, and JSON/CSV processing", ["Classes", "File I/O"]),
            ],
        },
        {
            "slug": "python-automation-api-development",
            "title": "Python Automation and API Development",
            "subtitle": "Demonstration Course • Automate repetitive workflows and build REST services",
            "description": "Learn how to automate business tasks using Python HTTP clients, scheduled scripts, webhooks, and REST APIs.",
            "category": "programming",
            "difficulty": "Intermediate",
            "program_type": "Certificate Course",
            "learning_format": "Project-Based Cohort",
            "skills": ["Python", "REST APIs", "httpx", "Automation Scripting"],
            "prerequisites": ["Python Programming fundamentals"],
            "learning_outcomes": [
                "Consume external APIs reliably with timeouts and retries",
                "Build automated notification and data-sync scripts",
                "Structure maintainable Python automation services",
            ],
            "practical_projects": ["Automated Lead Scoring & Notification Script"],
            "suitable_audience": "Python learners moving into backend and automation engineering.",
            "is_featured": False,
            "modules": [
                ("HTTP & External APIs", "Requests, auth headers, and rate-limit handling", ["httpx", "Error Handling"]),
                ("Workflow Automation", "Idempotency keys, logging, and retry logic", ["Idempotency", "Activity Logs"]),
            ],
        },
        {
            "slug": "data-structures-algorithms-python",
            "title": "Data Structures and Algorithms",
            "subtitle": "Demonstration Course • Strengthen algorithmic thinking for technical interviews",
            "description": "Practice arrays, hash maps, stacks, queues, trees, graphs, and complexity analysis in Python.",
            "category": "programming",
            "difficulty": "Intermediate",
            "program_type": "Certificate Course",
            "learning_format": "Instructor-Led & Hands-On",
            "skills": ["Algorithms", "Data Structures", "Python", "Complexity Analysis"],
            "prerequisites": ["Basic Python programming"],
            "learning_outcomes": [
                "Analyze time and space complexity using Big-O notation",
                "Select appropriate data structures for real engineering problems",
            ],
            "practical_projects": ["In-Memory Search Index & Trie Autocomplete"],
            "suitable_audience": "Students preparing for software and AI engineering interviews.",
            "is_featured": False,
            "modules": [
                ("Linear Structures", "Arrays, hash tables, stacks, and queues", ["Big-O", "Sliding Window"]),
                ("Trees & Graphs", "BFS, DFS, and shortest-path patterns", ["Traversals", "Recursion"]),
            ],
        },
        {
            "slug": "full-stack-web-development",
            "title": "Full-Stack Web Development",
            "subtitle": "Demonstration Course • Build end-to-end SaaS applications with React and FastAPI",
            "description": "Combine React, TypeScript, and Tailwind CSS on the frontend with FastAPI, SQLAlchemy, PostgreSQL, and cloud deployment on the backend.",
            "category": "web-development",
            "difficulty": "Intermediate",
            "program_type": "Specialization Track",
            "learning_format": "Project-Based Cohort",
            "skills": ["React", "TypeScript", "Tailwind CSS", "FastAPI", "PostgreSQL"],
            "prerequisites": ["Basic HTML/CSS and programming fundamentals"],
            "learning_outcomes": [
                "Architect clean client-server REST applications",
                "Implement secure authentication, migrations, and responsive UIs",
                "Deploy frontend and backend services to cloud platforms",
            ],
            "practical_projects": ["SaaS Lead Management Portal"],
            "suitable_audience": "Aspiring full-stack developers and internship candidates.",
            "is_featured": True,
            "modules": [
                ("React + TypeScript UI", "Component architecture, routing, and forms", ["React Router", "React Hook Form"]),
                ("FastAPI & SQLAlchemy", "Schemas, ORM relationships, and Alembic", ["REST APIs", "Migrations"]),
                ("Security & Deployment", "CORS, Argon2id auth, and cloud hosting", ["Vercel & Render", "Testing"]),
            ],
        },
        {
            "slug": "react-frontend-development",
            "title": "React Frontend Development",
            "subtitle": "Demonstration Course • Craft fast, accessible interfaces with React and TypeScript",
            "description": "Deep dive into React hooks, state management, accessible forms, code splitting, and responsive Tailwind CSS layouts.",
            "category": "web-development",
            "difficulty": "Beginner",
            "program_type": "Certificate Course",
            "learning_format": "Instructor-Led & Hands-On",
            "skills": ["React", "TypeScript", "Tailwind CSS", "Accessibility"],
            "prerequisites": ["Basic JavaScript and HTML/CSS"],
            "learning_outcomes": [
                "Build reusable, type-safe React components",
                "Implement responsive layouts and keyboard-accessible modals",
            ],
            "practical_projects": ["Interactive Course Catalogue & Comparison UI"],
            "suitable_audience": "Frontend beginners and UI-focused developers.",
            "is_featured": False,
            "modules": [
                ("Components & Hooks", "State, effects, refs, and custom hooks", ["useState", "useEffect"]),
                ("Routing & Performance", "React Router, lazy loading, and Vitest", ["Code Splitting", "Testing"]),
            ],
        },
        {
            "slug": "backend-development-fastapi",
            "title": "Backend Development with FastAPI",
            "subtitle": "Demonstration Course • Design high-reliability Python APIs with Pydantic and SQLAlchemy",
            "description": "Learn API design, dependency injection, database modeling, migrations, rate limiting, and Pytest integration testing.",
            "category": "web-development",
            "difficulty": "Intermediate",
            "program_type": "Certificate Course",
            "learning_format": "Instructor-Led & Hands-On",
            "skills": ["FastAPI", "Python", "Pydantic", "SQLAlchemy", "Pytest"],
            "prerequisites": ["Python Programming"],
            "learning_outcomes": [
                "Build validated REST endpoints with OpenAPI documentation",
                "Write automated Pytest suites with isolated test databases",
            ],
            "practical_projects": ["Multi-Endpoint Enquiry & Workflow API"],
            "suitable_audience": "Backend learners and Python developers.",
            "is_featured": False,
            "modules": [
                ("FastAPI & Pydantic", "Routers, schemas, and exception handling", ["Validation", "OpenAPI"]),
                ("Database & Auth", "SQLAlchemy ORM, Alembic, and session auth", ["Migrations", "Security"]),
            ],
        },
        {
            "slug": "industrial-iot-fundamentals",
            "title": "Industrial IoT Fundamentals",
            "subtitle": "Demonstration Course • Understand connected sensors, telemetry, and edge architectures",
            "description": "Explore industrial sensor networks, telemetry protocols, edge-to-cloud pipelines, and predictive maintenance concepts.",
            "category": "industrial-iot",
            "difficulty": "Beginner",
            "program_type": "Certificate Course",
            "learning_format": "Instructor-Led & Hands-On",
            "skills": ["Industrial IoT", "Sensors", "Telemetry", "Edge Computing"],
            "prerequisites": ["Basic electronics or programming interest"],
            "learning_outcomes": [
                "Design end-to-end sensor-to-cloud data architectures",
                "Evaluate connectivity and reliability trade-offs in industrial environments",
            ],
            "practical_projects": ["Factory Temperature Telemetry Blueprint"],
            "suitable_audience": "Engineering students and hardware enthusiasts.",
            "is_featured": True,
            "modules": [
                ("IoT Architecture", "Sensors, gateways, and cloud ingestion", ["Edge vs Cloud", "Protocols"]),
                ("Industrial Use Cases", "Telemetry monitoring and alerting workflows", ["Dashboards", "Alerts"]),
            ],
        },
        {
            "slug": "esp32-sensor-integration",
            "title": "ESP32 and Sensor Integration",
            "subtitle": "Demonstration Course • Interface real-world sensors with ESP32 microcontrollers",
            "description": "Hands-on interfacing of digital/analog sensors, Wi-Fi connectivity, and structured JSON telemetry payloads on ESP32.",
            "category": "industrial-iot",
            "difficulty": "Intermediate",
            "program_type": "Skill Workshop",
            "learning_format": "Hands-On Lab",
            "skills": ["ESP32", "Embedded C/Python", "Sensor Interfacing", "Wi-Fi"],
            "prerequisites": ["Industrial IoT Fundamentals"],
            "learning_outcomes": [
                "Read and calibrate sensor signals on ESP32",
                "Transmit reliable JSON telemetry over Wi-Fi",
            ],
            "practical_projects": ["ESP32 Environmental Telemetry Node"],
            "suitable_audience": "Embedded and IoT engineering learners.",
            "is_featured": False,
            "modules": [
                ("GPIO & Protocols", "ADC, I2C, and SPI sensor reading", ["Calibration", "Sampling"]),
                ("Connected Telemetry", "Formatting and publishing device payloads", ["JSON", "Reconnect Logic"]),
            ],
        },
        {
            "slug": "mqtt-real-time-monitoring",
            "title": "MQTT and Real-Time Monitoring",
            "subtitle": "Demonstration Course • Build pub/sub telemetry pipelines and live dashboards",
            "description": "Learn MQTT brokers, QoS levels, topic hierarchies, and storing streaming device data for monitoring dashboards.",
            "category": "industrial-iot",
            "difficulty": "Intermediate",
            "program_type": "Certificate Course",
            "learning_format": "Project-Based Cohort",
            "skills": ["MQTT", "Real-Time Monitoring", "Python", "Time-Series Data"],
            "prerequisites": ["Basic networking or Python"],
            "learning_outcomes": [
                "Configure MQTT topics, QoS, and retained messages",
                "Ingest telemetry into relational databases and dashboards",
            ],
            "practical_projects": ["MQTT Telemetry Ingestion Service"],
            "suitable_audience": "IoT developers and automation engineers.",
            "is_featured": False,
            "modules": [
                ("MQTT Essentials", "Brokers, topics, QoS 0/1/2, and security", ["Pub/Sub", "TLS"]),
                ("Ingestion & Alerts", "Persisting telemetry and threshold rules", ["Storage", "Alerting"]),
            ],
        },
        {
            "slug": "sql-database-fundamentals",
            "title": "SQL and Database Fundamentals",
            "subtitle": "Demonstration Course • Master relational modeling, joins, indexes, and PostgreSQL",
            "description": "Design normalized relational schemas, write analytical SQL queries, and understand transactions and indexing.",
            "category": "data-and-cloud",
            "difficulty": "Beginner",
            "program_type": "Certificate Course",
            "learning_format": "Self-Paced & Guided",
            "skills": ["SQL", "PostgreSQL", "Schema Design", "Indexing"],
            "prerequisites": ["No prior database experience required"],
            "learning_outcomes": [
                "Normalize tables with primary keys and foreign key constraints",
                "Write aggregations, joins, and filtered queries efficiently",
            ],
            "practical_projects": ["Normalized Lead & Workflow Database Schema"],
            "suitable_audience": "Beginners, backend developers, and data analysts.",
            "is_featured": False,
            "modules": [
                ("Relational Modeling", "Entities, keys, and normalization", ["ER Diagrams", "Constraints"]),
                ("Querying & Performance", "Joins, aggregations, and indexes", ["GROUP BY", "Indexes"]),
            ],
        },
        {
            "slug": "data-analytics-with-python",
            "title": "Data Analytics with Python",
            "subtitle": "Demonstration Course • Clean, analyze, and visualize business datasets",
            "description": "Use Python to clean messy datasets, compute KPIs, build conversion funnels, and communicate insights clearly.",
            "category": "data-and-cloud",
            "difficulty": "Beginner",
            "program_type": "Certificate Course",
            "learning_format": "Instructor-Led & Hands-On",
            "skills": ["Python", "Data Analysis", "KPIs", "Visualization"],
            "prerequisites": ["Basic Python syntax"],
            "learning_outcomes": [
                "Transform raw operational logs into clean summary tables",
                "Calculate conversion rates and trend metrics accurately",
            ],
            "practical_projects": ["Enquiry Funnel & Source Attribution Report"],
            "suitable_audience": "Aspiring data analysts and business teams.",
            "is_featured": False,
            "modules": [
                ("Data Cleaning", "Handling missing values and date ranges", ["Normalization", "Filtering"]),
                ("Business Metrics", "Funnels, cohorts, and trend charts", ["Aggregations", "Storytelling"]),
            ],
        },
        {
            "slug": "ai-business-automation",
            "title": "AI Business Automation",
            "subtitle": "Demonstration Course • Design AI-powered lead capture and workflow automation systems",
            "description": "Learn how to combine LLM assistants, rule-based scoring, idempotent APIs, and persistent workflow logging to automate customer operations.",
            "category": "business-automation",
            "difficulty": "Intermediate",
            "program_type": "Specialization Track",
            "learning_format": "Project-Based Cohort",
            "skills": ["Business Automation", "AI Assistants", "Lead Scoring", "Workflow Design"],
            "prerequisites": ["Basic web or Python familiarity"],
            "learning_outcomes": [
                "Design deterministic lead qualification rules alongside AI enrichment",
                "Build resilient workflows with step-level logging and retries",
            ],
            "practical_projects": ["End-to-End AI Lead Qualification Pipeline"],
            "suitable_audience": "Automation engineers, founders, and technical teams.",
            "is_featured": True,
            "modules": [
                ("Automation Architecture", "Triggers, idempotency, and outbox patterns", ["Reliability", "Audit Logs"]),
                ("AI + Rule Hybrid Systems", "Combining Gemini summaries with deterministic scoring", ["Explainability", "Fallbacks"]),
            ],
        },
    ]

    course_by_slug: Dict[str, Course] = {}
    for c_item in courses_seed:
        cat = cat_by_slug[c_item["category"]]
        course = Course(
            slug=c_item["slug"],
            title=c_item["title"],
            subtitle=c_item["subtitle"],
            description=c_item["description"],
            category_id=cat.id,
            difficulty=c_item["difficulty"],
            program_type=c_item["program_type"],
            learning_format=c_item["learning_format"],
            skills=c_item["skills"],
            prerequisites=c_item["prerequisites"],
            learning_outcomes=c_item["learning_outcomes"],
            practical_projects=c_item["practical_projects"],
            suitable_audience=c_item["suitable_audience"],
            status="published",
            is_featured=c_item["is_featured"],
        )
        db.add(course)
        db.flush()
        course_by_slug[course.slug] = course

        for idx, (m_title, m_desc, m_topics) in enumerate(c_item["modules"], start=1):
            db.add(
                CourseModule(
                    course_id=course.id,
                    order_index=idx,
                    title=m_title,
                    description=m_desc,
                    topics=m_topics,
                    outcomes=[],
                )
            )

    pathways_seed = [
        {
            "slug": "ai-engineer",
            "title": "AI Engineer",
            "description": "Progress from Python foundations to machine learning, generative AI, and production LLM application engineering.",
            "required_skills": ["Python", "Machine Learning", "Google Gemini API", "FastAPI", "SQL"],
            "prerequisites": ["Logical problem-solving mindset; no prior AI background required"],
            "suggested_projects": ["Knowledge-Grounded AI Assistant", "Automated Lead Scoring Engine"],
            "steps": [
                ("Python Fundamentals", "Master core syntax, data structures, and modular scripting.", "python-programming"),
                ("Data & SQL Foundations", "Learn relational modeling and analytical querying.", "sql-database-fundamentals"),
                ("Machine Learning", "Build supervised and unsupervised ML pipelines.", "ai-machine-learning-fundamentals"),
                ("Generative AI & LLMs", "Integrate Gemini with structured outputs and grounding.", "generative-ai-llm-applications"),
                ("AI Business Automation", "Combine AI enrichment with resilient workflow execution.", "ai-business-automation"),
            ],
        },
        {
            "slug": "full-stack-developer",
            "title": "Full-Stack Developer",
            "description": "Master modern React + TypeScript frontends, FastAPI backends, relational databases, and cloud deployment.",
            "required_skills": ["React", "TypeScript", "Tailwind CSS", "FastAPI", "PostgreSQL"],
            "prerequisites": ["Basic computer literacy and HTML/CSS curiosity"],
            "suggested_projects": ["Course Discovery & Lead Management SaaS"],
            "steps": [
                ("Python Foundations", "Build backend programming fluency.", "python-programming"),
                ("React Frontend Development", "Create responsive, accessible React + TypeScript UIs.", "react-frontend-development"),
                ("Backend Development with FastAPI", "Build validated REST APIs and auth.", "backend-development-fastapi"),
                ("SQL & Databases", "Design normalized schemas and migrations.", "sql-database-fundamentals"),
                ("Full-Stack Capstone", "Unify frontend, backend, and cloud deployment.", "full-stack-web-development"),
            ],
        },
        {
            "slug": "python-developer",
            "title": "Python Developer",
            "description": "Develop production Python fluency from fundamentals to algorithms, APIs, and workflow automation.",
            "required_skills": ["Python", "OOP", "Data Structures", "REST APIs", "Automation"],
            "prerequisites": ["None — suitable for complete beginners"],
            "suggested_projects": ["Automated API Integration & Reporting CLI"],
            "steps": [
                ("Python Programming", "Learn syntax, collections, and OOP.", "python-programming"),
                ("Data Structures & Algorithms", "Build problem-solving speed and efficiency.", "data-structures-algorithms-python"),
                ("Python Automation & APIs", "Automate workflows and integrate external services.", "python-automation-api-development"),
                ("Backend with FastAPI", "Serve Python services over REST.", "backend-development-fastapi"),
            ],
        },
        {
            "slug": "data-analyst",
            "title": "Data Analyst",
            "description": "Turn operational records into clear metrics, conversion funnels, and executive dashboards.",
            "required_skills": ["SQL", "Python", "Data Cleaning", "KPI Modeling"],
            "prerequisites": ["Basic spreadsheet or math comfort"],
            "suggested_projects": ["Lead Funnel & Source Attribution Dashboard"],
            "steps": [
                ("SQL & Database Fundamentals", "Query and aggregate relational datasets.", "sql-database-fundamentals"),
                ("Python Programming", "Automate data cleaning and transformations.", "python-programming"),
                ("Data Analytics with Python", "Compute KPIs and visualize trends.", "data-analytics-with-python"),
            ],
        },
        {
            "slug": "industrial-iot-engineer",
            "title": "Industrial IoT Engineer",
            "description": "Connect physical sensors to real-time cloud dashboards using ESP32 and MQTT telemetry.",
            "required_skills": ["Industrial IoT", "ESP32", "MQTT", "Python", "Telemetry"],
            "prerequisites": ["Interest in hardware and networking"],
            "suggested_projects": ["Real-Time MQTT Sensor Monitoring Pipeline"],
            "steps": [
                ("Industrial IoT Fundamentals", "Understand edge-to-cloud architectures.", "industrial-iot-fundamentals"),
                ("ESP32 & Sensor Integration", "Acquire and calibrate real sensor data.", "esp32-sensor-integration"),
                ("MQTT & Real-Time Monitoring", "Stream and persist telemetry reliably.", "mqtt-real-time-monitoring"),
            ],
        },
        {
            "slug": "automation-engineer",
            "title": "Automation Engineer",
            "description": "Architect reliable, event-triggered business workflows combining deterministic rules and AI.",
            "required_skills": ["Workflow Design", "Python", "REST APIs", "LLMs", "Idempotency"],
            "prerequisites": ["Basic programming familiarity"],
            "suggested_projects": ["Event-Triggered Lead Qualification & Notification Engine"],
            "steps": [
                ("Python Programming", "Build scripting fundamentals.", "python-programming"),
                ("Python Automation & APIs", "Integrate external services safely.", "python-automation-api-development"),
                ("Generative AI & LLMs", "Add structured AI enrichment.", "generative-ai-llm-applications"),
                ("AI Business Automation", "Implement step logging, retries, and scoring.", "ai-business-automation"),
            ],
        },
    ]

    for p_item in pathways_seed:
        pathway = CareerPathway(
            slug=p_item["slug"],
            title=p_item["title"],
            description=p_item["description"],
            required_skills=p_item["required_skills"],
            prerequisites=p_item["prerequisites"],
            suggested_projects=p_item["suggested_projects"],
            status="published",
        )
        db.add(pathway)
        db.flush()
        for idx, (s_title, s_desc, c_slug) in enumerate(p_item["steps"], start=1):
            c_obj = course_by_slug.get(c_slug)
            db.add(
                CareerPathwayStep(
                    pathway_id=pathway.id,
                    step_order=idx,
                    title=s_title,
                    description=s_desc,
                    course_id=c_obj.id if c_obj else None,
                )
            )

    internships_seed = [
        {
            "slug": "ai-llm-engineering",
            "title": "AI / LLM Engineering Track",
            "track_name": "AI & LLM Engineering",
            "description": "Demonstration internship track focused on building grounded Gemini assistants, structured output pipelines, and prompt safety evaluations.",
            "required_skills": ["Python", "FastAPI", "Prompt Engineering", "REST APIs"],
            "learning_objectives": [
                "Integrate LLM APIs with Pydantic-validated structured outputs",
                "Implement retrieval grounding and prompt injection defenses",
                "Write automated evaluation and regression test suites",
            ],
            "project_work": "Build and deploy an AI-powered business assistant with persistent conversation history and lead handoff.",
            "duration_label": "Configurable (Demonstration Track)",
            "mode": "Remote / Hybrid (Demonstration)",
            "selection_info": "Demonstration track for portfolio & assessment showcase. Submit an Internship Enquiry to request current availability.",
        },
        {
            "slug": "full-stack-development",
            "title": "Full-Stack Development Track",
            "track_name": "Full-Stack Web Development",
            "description": "Demonstration internship track covering React + TypeScript interfaces, FastAPI services, and PostgreSQL persistence.",
            "required_skills": ["React", "TypeScript", "Python", "SQL"],
            "learning_objectives": [
                "Design responsive multi-page React applications",
                "Build authenticated REST APIs with Alembic migrations",
            ],
            "project_work": "Develop a searchable course catalogue and admin management console.",
            "duration_label": "Configurable (Demonstration Track)",
            "mode": "Remote / Hybrid (Demonstration)",
            "selection_info": "Demonstration track. Submit an enquiry to check upcoming project cohort availability.",
        },
        {
            "slug": "python-development",
            "title": "Python Development Track",
            "track_name": "Python Development",
            "description": "Demonstration internship track focused on clean Python services, API integrations, and automated data pipelines.",
            "required_skills": ["Python", "OOP", "Pytest", "APIs"],
            "learning_objectives": [
                "Write modular, tested Python packages",
                "Build reliable external API integrations",
            ],
            "project_work": "Create an automated lead scoring and CSV export service.",
            "duration_label": "Configurable (Demonstration Track)",
            "mode": "Remote (Demonstration)",
            "selection_info": "Demonstration track. Submit an enquiry for track details.",
        },
        {
            "slug": "industrial-iot",
            "title": "Industrial IoT Track",
            "track_name": "Industrial IoT",
            "description": "Demonstration internship track covering ESP32 telemetry, MQTT ingestion, and monitoring dashboards.",
            "required_skills": ["ESP32", "MQTT", "Python", "Sensors"],
            "learning_objectives": [
                "Build reliable MQTT sensor-to-database pipelines",
                "Visualize live telemetry in web dashboards",
            ],
            "project_work": "Prototype an industrial telemetry ingestion and alerting service.",
            "duration_label": "Configurable (Demonstration Track)",
            "mode": "Hybrid (Demonstration)",
            "selection_info": "Demonstration track. Submit an enquiry for hardware & track availability.",
        },
        {
            "slug": "business-automation",
            "title": "Business Automation Track",
            "track_name": "Business Automation",
            "description": "Demonstration internship track focused on event-triggered workflows, rule engines, and CRM integrations.",
            "required_skills": ["Python", "Workflows", "SQL", "APIs"],
            "learning_objectives": [
                "Design idempotent workflow execution engines",
                "Implement step-level logging and safe retries",
            ],
            "project_work": "Build a multi-step lead qualification and notification workflow.",
            "duration_label": "Configurable (Demonstration Track)",
            "mode": "Remote (Demonstration)",
            "selection_info": "Demonstration track. Submit an enquiry to connect with our team.",
        },
    ]

    for i_item in internships_seed:
        db.add(InternshipTrack(**i_item, status="published"))

    business_seed = [
        {
            "slug": "ai-customer-assistants",
            "title": "AI Customer Assistants",
            "summary": "Deploy knowledge-grounded Gemini assistants that answer customer questions 24/7 without inventing policies or pricing.",
            "problem_statement": "Visitors leave websites when they cannot quickly find answers about programs, services, or next steps.",
            "proposed_solution": "A backend-controlled Gemini assistant grounded in your editable Knowledge Base with structured intent detection.",
            "workflow_explanation": "Visitor asks question → Backend retrieves relevant knowledge entries → Gemini generates grounded response → Contextual enquiry action offered when relevant.",
            "intended_benefits": ["Instant grounded answers", "Reduced repetitive support load", "Seamless enquiry handoff"],
            "use_cases": ["Education & training portals", "B2B technical consulting websites"],
        },
        {
            "slug": "automated-lead-capture",
            "title": "Automated Lead Capture",
            "summary": "Capture validated, context-rich enquiries from course pages, service cards, and AI conversations with zero duplicates.",
            "problem_statement": "Generic contact forms miss context and create duplicate records when users double-click.",
            "proposed_solution": "Context-aware enquiry forms with frontend + backend validation, idempotency keys, and unique reference IDs.",
            "workflow_explanation": "User submits contextual form → Idempotency & Pydantic validation → Lead stored with source & entity reference → Instant reference ID returned.",
            "intended_benefits": ["Clean validated lead data", "Exact source attribution", "Zero duplicate submissions"],
            "use_cases": ["Course enrolments", "Internship applications", "Consultation requests"],
        },
        {
            "slug": "intelligent-lead-qualification",
            "title": "Intelligent Lead Qualification",
            "summary": "Automatically score and prioritize every enquiry (Hot, Warm, Cold) with transparent, auditable rules.",
            "problem_statement": "Sales and admissions teams waste time manually triaging low-intent vs. ready-to-enrol enquiries.",
            "proposed_solution": "Deterministic 0–100 rule-based scoring paired with optional AI enquiry summaries and follow-up suggestions.",
            "workflow_explanation": "Lead saved → Rule engine calculates score & reasons → Priority assigned → Optional Gemini summary added.",
            "intended_benefits": ["Consistent priority triage", "Transparent scoring reasons", "No demographic bias"],
            "use_cases": ["Admissions triage", "B2B sales qualification"],
        },
        {
            "slug": "workflow-automation",
            "title": "Workflow Automation",
            "summary": "Orchestrate reliable multi-step business workflows with persistent execution logs and idempotent step retries.",
            "problem_statement": "Fragile scripts fail silently when email or AI providers experience transient outages.",
            "proposed_solution": "Persistent workflow execution & step tracking that commits core records first and retries failed external steps safely.",
            "workflow_explanation": "Event trigger → Step-by-step execution logged → External failures isolated → Admin retry without duplicate emails.",
            "intended_benefits": ["Full auditability", "Resilient to external outages", "No silent data loss"],
            "use_cases": ["Lead onboarding", "Automated notifications"],
        },
        {
            "slug": "crm-integration",
            "title": "CRM Integration",
            "summary": "Connect captured leads, status histories, and internal notes cleanly with your existing operational tools.",
            "problem_statement": "Lead data trapped in email inboxes cannot be tracked across team members.",
            "proposed_solution": "Structured REST APIs, status audit trails, and formula-safe CSV exports ready for CRM sync.",
            "workflow_explanation": "Lead qualified → Stored in PostgreSQL → Reviewed in Admin Console or exported safely.",
            "intended_benefits": ["Centralized lead history", "Safe CSV exports", "API-first extensibility"],
            "use_cases": ["Admissions CRM", "Agency pipeline tracking"],
        },
        {
            "slug": "business-analytics",
            "title": "Business Analytics",
            "summary": "Track enquiry trends, conversion funnels, service popularity, and automation reliability from live database records.",
            "problem_statement": "Teams lack visibility into which courses or channels drive qualified leads.",
            "proposed_solution": "Database-derived analytics dashboards with date-range filtering and funnel metrics.",
            "workflow_explanation": "Persisted leads & conversations → Aggregated by backend queries → Visualized with Recharts.",
            "intended_benefits": ["Evidence-based decisions", "Real database metrics", "Channel attribution"],
            "use_cases": ["Marketing attribution", "Program demand analysis"],
        },
        {
            "slug": "employee-technology-training",
            "title": "Employee Technology Training",
            "summary": "Upskill engineering and operations teams in Python, Full-Stack Web Development, AI/LLMs, and Industrial IoT.",
            "problem_statement": "Organizations need practical, project-oriented training aligned with modern AI and cloud stacks.",
            "proposed_solution": "Configurable demonstration training tracks tailored to team skill levels and business goals.",
            "workflow_explanation": "Submit business training requirement → Team reviews goals → Tailored program proposal shared.",
            "intended_benefits": ["Practical project focus", "Modern tech stack", "Configurable curriculum"],
            "use_cases": ["Engineering onboarding", "AI readiness workshops"],
        },
    ]

    for b_item in business_seed:
        db.add(BusinessService(**b_item, status="published"))

    global_faqs = [
        (
            "Are the listed courses and internship tracks official Codenixia offerings?",
            "No. All courses, internship tracks, and business services displayed on NexaFlow AI are configurable demonstration entries created for the Codenixia Round-1 Practical Assessment.",
        ),
        (
            "How does the AI Career Counsellor work?",
            "The assistant is powered by the Google Gemini API via our FastAPI backend. It retrieves relevant published catalogue and knowledge-base entries to provide grounded answers without inventing fees or schedules.",
        ),
        (
            "What happens after I submit an enquiry?",
            "Your enquiry is validated, saved to the database with a unique reference number (NX-YYYYMMDD-XXXX), automatically scored by our workflow engine, and made available in the Admin Console.",
        ),
        (
            "Why are course fees or exact batch dates not listed?",
            "Pricing, batch schedules, and availability are intentionally not fabricated. Submit an enquiry on any course or service page to receive verified details from the team.",
        ),
        (
            "How can administrators update courses or knowledge entries?",
            "Authorized administrators can sign in to the Admin Console to create, edit, publish, or archive courses, career pathways, internships, services, and knowledge entries.",
        ),
    ]

    for idx, (q, a) in enumerate(global_faqs, start=1):
        db.add(CourseFAQ(course_id=None, question=q, answer=a, order_index=idx, is_active=True))

    db.commit()
    return len(courses_seed)
