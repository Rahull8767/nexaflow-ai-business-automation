"""Secure CLI script to create or update an administrator account."""

import getpass
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models.admin import Administrator
from app.utils.security import hash_password


def main() -> None:
    settings = get_settings()
    Base.metadata.create_all(bind=engine)

    email = os.environ.get("ADMIN_EMAIL") or settings.ADMIN_EMAIL
    if not email:
        email = input("Admin email: ").strip()

    password = os.environ.get("ADMIN_PASSWORD") or settings.ADMIN_PASSWORD
    if not password:
        password = getpass.getpass("Admin password (min 8 chars): ")

    if len(password) < 8:
        print("Error: Password must be at least 8 characters.", file=sys.stderr)
        sys.exit(1)

    db = SessionLocal()
    try:
        normalized = email.strip().lower()
        existing = db.query(Administrator).filter(Administrator.email == normalized).first()
        if existing:
            existing.password_hash = hash_password(password)
            existing.is_active = True
            db.commit()
            print(f"Updated password for administrator: {normalized}")
        else:
            admin = Administrator(
                email=normalized,
                password_hash=hash_password(password),
                role="admin",
                is_active=True,
            )
            db.add(admin)
            db.commit()
            print(f"Created administrator: {normalized}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
