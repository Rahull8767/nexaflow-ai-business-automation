"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
ENV_FILE_PATH = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    """Typed application settings with startup validation."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE_PATH),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_ENV: str = "development"
    APP_NAME: str = "NexaFlow AI"
    APP_VERSION: str = "1.0.0"

    DATABASE_URL: str = "sqlite:///./nexaflow.db"

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_TIMEOUT_SECONDS: float = 20.0

    SECRET_KEY: str = "dev-only-insecure-secret-key-change-in-production"
    SESSION_EXPIRE_HOURS: int = 24
    FRONTEND_URL: str = "http://localhost:5173"
    ALLOWED_ORIGINS: str = ""

    ADMIN_EMAIL: str = "admin@nexaflow.example.com"
    ADMIN_PASSWORD: str = ""

    EMAIL_ENABLED: bool = False
    RESEND_API_KEY: str = ""
    EMAIL_FROM: str = "NexaFlow AI <onboarding@resend.dev>"
    ADMIN_NOTIFICATION_EMAIL: str = ""

    CONVERSATION_RETENTION_DAYS: int = 90
    MAX_CHAT_HISTORY_MESSAGES: int = 10
    MAX_USER_MESSAGE_LENGTH: int = 2000

    RATE_LIMIT_CHAT_PER_MINUTE: int = 20
    RATE_LIMIT_LEADS_PER_MINUTE: int = 10
    RATE_LIMIT_LOGIN_PER_MINUTE: int = 10

    @field_validator("GEMINI_API_KEY", "GEMINI_MODEL", mode="before")
    @classmethod
    def clean_secret_strings(cls, v: str) -> str:
        if not v:
            return ""
        return str(v).strip().strip('"').strip("'")

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        """Normalize postgres:// or postgresql:// URLs to use psycopg3 driver."""
        if not v:
            return "sqlite:///./nexaflow.db"
        if v.startswith("postgres://"):
            return v.replace("postgres://", "postgresql+psycopg://", 1)
        if v.startswith("postgresql://") and "+psycopg" not in v:
            return v.replace("postgresql://", "postgresql+psycopg://", 1)
        return v

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.lower() == "production"

    @property
    def cors_origins(self) -> List[str]:
        origins = [o.strip().rstrip("/") for o in self.FRONTEND_URL.split(",") if o.strip()]
        if self.ALLOWED_ORIGINS:
            origins.extend(
                [o.strip().rstrip("/") for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]
            )
        if not self.is_production:
            for dev_origin in ("http://localhost:5173", "http://127.0.0.1:5173"):
                if dev_origin not in origins:
                    origins.append(dev_origin)
        return list(dict.fromkeys(origins))


@lru_cache
def get_settings() -> Settings:
    return Settings()
