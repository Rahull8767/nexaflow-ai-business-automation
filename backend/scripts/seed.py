"""Seed default demonstration knowledge base entries."""

import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import Base, SessionLocal, engine
from app.services.knowledge_service import seed_default_knowledge


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        count = seed_default_knowledge(db)
        print(f"Seeded {count} knowledge base entries.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
