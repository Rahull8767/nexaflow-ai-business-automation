"""Admin authentication routes: login, logout, and current user."""

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.admin import Administrator
from app.schemas.auth import AdminUserOut, LoginRequest, LoginResponse
from app.services.auth_service import (
    SESSION_COOKIE_NAME,
    authenticate_admin,
    create_admin_session,
    get_current_admin,
    revoke_session_from_request,
)
from app.utils.rate_limit import get_client_ip, rate_limiter

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=LoginResponse)
def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    rate_limiter.check(f"login:{get_client_ip(request)}", settings.RATE_LIMIT_LOGIN_PER_MINUTE)

    admin = authenticate_admin(db, str(payload.email), payload.password)
    if not admin:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token, expires_at = create_admin_session(db, admin)
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=settings.is_production,
        samesite="none" if settings.is_production else "lax",
        max_age=settings.SESSION_EXPIRE_HOURS * 3600,
        path="/",
    )

    return LoginResponse(
        access_token=token,
        expires_at=expires_at,
        admin=AdminUserOut.model_validate(admin),
    )


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    settings = get_settings()
    revoke_session_from_request(db, request)
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        secure=settings.is_production,
        samesite="none" if settings.is_production else "lax",
    )
    return {"message": "Logged out successfully."}


@router.get("/me", response_model=AdminUserOut)
def get_me(current_admin: Administrator = Depends(get_current_admin)):
    return AdminUserOut.model_validate(current_admin)
