"""Pytest fixtures with isolated in-memory SQLite database and external service isolation."""

import os
import sys

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.config import get_settings
from app.database import Base, get_db
from app.main import app
from app.services.auth_service import ensure_admin_user
from app.services.knowledge_service import seed_default_knowledge
from app.utils.rate_limit import rate_limiter

TEST_ADMIN_EMAIL = "admin@test.nexaflow.ai"
TEST_ADMIN_PASSWORD = "TestPassword123!"


@pytest.fixture(autouse=True)
def isolate_external_env(monkeypatch):
    """Ensure automated tests never depend on developer .env credentials."""
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("EMAIL_ENABLED", "false")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture()
def db_session():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    seed_default_knowledge(session)
    ensure_admin_user(session, TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD)
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db_session):
    rate_limiter.reset()

    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_headers(client):
    resp = client.post(
        "/api/auth/login",
        json={"email": TEST_ADMIN_EMAIL, "password": TEST_ADMIN_PASSWORD},
    )
    assert resp.status_code == 200
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
