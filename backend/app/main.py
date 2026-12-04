"""FastAPI application entrypoint with CORS, exception handling, and startup initialization."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.routers import (
    admin_catalogue,
    admin_conversations,
    admin_dashboard,
    admin_knowledge,
    admin_leads,
    admin_workflows,
    auth,
    catalogue,
    public,
)
from app.services.auth_service import ensure_admin_user
from app.services.catalogue_service import seed_catalogue_data
from app.services.knowledge_service import seed_default_knowledge

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("nexaflow")


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    # Ensure schema exists for local/dev convenience; production uses Alembic migrations
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seeded = seed_default_knowledge(db)
        if seeded:
            logger.info("Seeded %d default knowledge entries.", seeded)
        cat_seeded = seed_catalogue_data(db)
        if cat_seeded:
            logger.info("Seeded %d demonstration courses into catalogue.", cat_seeded)
        if settings.ADMIN_EMAIL and settings.ADMIN_PASSWORD:
            ensure_admin_user(db, settings.ADMIN_EMAIL, settings.ADMIN_PASSWORD)
            logger.info("Verified initial admin account from environment.")
    finally:
        db.close()
    yield


settings = get_settings()

app = FastAPI(
    title="NexaFlow AI API",
    description="AI-powered business automation and lead management platform API.",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Session-Token"],
)


@app.exception_handler(HTTPException)
async def http_exception_handler(_: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "error": True},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_: Request, exc: RequestValidationError):
    errors = []
    for err in exc.errors():
        loc = ".".join(str(part) for part in err.get("loc", []) if part != "body")
        errors.append({"field": loc, "message": err.get("msg", "Invalid value")})
    return JSONResponse(
        status_code=422,
        content={
            "detail": errors[0]["message"] if errors else "Validation failed.",
            "errors": errors,
            "error": True,
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(_: Request, exc: Exception):
    logger.exception("Unhandled server exception: %s", type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected internal error occurred. Please try again later.",
            "error": True,
        },
    )


app.include_router(public.router)
app.include_router(catalogue.router)
app.include_router(auth.router)
app.include_router(admin_leads.router)
app.include_router(admin_dashboard.router)
app.include_router(admin_workflows.router)
app.include_router(admin_conversations.router)
app.include_router(admin_knowledge.router)
app.include_router(admin_catalogue.router)
