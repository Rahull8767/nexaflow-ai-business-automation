"""Admin authentication service with Argon2id, server-side sessions, and JWT tokens."""

from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

import jwt
from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db, utc_now
from app.models.admin import AdminSession, Administrator
from app.utils.security import generate_token, hash_password, verify_password

SESSION_COOKIE_NAME = "nexaflow_admin_session"


def authenticate_admin(db: Session, email: str, password: str) -> Optional[Administrator]:
    admin = (
        db.query(Administrator)
        .filter(Administrator.email == email.strip().lower(), Administrator.is_active.is_(True))
        .first()
    )
    if not admin:
        return None
    if not verify_password(password, admin.password_hash):
        return None
    return admin


def create_admin_session(db: Session, admin: Administrator) -> Tuple[str, datetime]:
    settings = get_settings()
    session_id = generate_token(24)
    expires_at = utc_now() + timedelta(hours=settings.SESSION_EXPIRE_HOURS)

    db_session = AdminSession(
        session_id=session_id,
        administrator_id=admin.id,
        expires_at=expires_at,
        is_revoked=False,
    )
    db.add(db_session)
    db.commit()

    payload = {
        "sub": str(admin.id),
        "sid": session_id,
        "exp": int(expires_at.timestamp()),
        "iat": int(utc_now().timestamp()),
    }
    token = jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")
    return token, expires_at


def _extract_token(request: Request) -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    cookie_token = request.cookies.get(SESSION_COOKIE_NAME)
    if cookie_token:
        return cookie_token
    return None


def _decode_session_id(token: str) -> Optional[str]:
    settings = get_settings()
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=["HS256"])
        return payload.get("sid")
    except jwt.PyJWTError:
        return None


def revoke_session_from_request(db: Session, request: Request) -> None:
    token = _extract_token(request)
    if not token:
        return
    sid = _decode_session_id(token)
    if not sid:
        return
    db_session = db.query(AdminSession).filter(AdminSession.session_id == sid).first()
    if db_session:
        db_session.is_revoked = True
        db.commit()


def get_current_admin(
    request: Request, db: Session = Depends(get_db)
) -> Administrator:
    token = _extract_token(request)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    sid = _decode_session_id(token)
    if not sid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token.",
        )

    db_session = db.query(AdminSession).filter(AdminSession.session_id == sid).first()
    if not db_session or db_session.is_revoked:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has been revoked or does not exist.",
        )

    expires_at = db_session.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= utc_now():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired. Please sign in again.",
        )

    admin = (
        db.query(Administrator)
        .filter(Administrator.id == db_session.administrator_id, Administrator.is_active.is_(True))
        .first()
    )
    if not admin:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Administrator account is inactive.",
        )

    db_session.last_seen_at = utc_now()
    db.commit()
    return admin


def ensure_admin_user(db: Session, email: str, password: str) -> Administrator:
    """Create or return an administrator account (used by setup script)."""
    normalized_email = email.strip().lower()
    existing = db.query(Administrator).filter(Administrator.email == normalized_email).first()
    if existing:
        return existing
    admin = Administrator(
        email=normalized_email,
        password_hash=hash_password(password),
        role="admin",
        is_active=True,
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin
