from collections.abc import Generator

from sqlalchemy.orm import Session

from app.db.session import SessionLocal, get_engine


def get_db() -> Generator[Session | None, None, None]:
    try:
        db = SessionLocal(bind=get_engine())
    except Exception as e:
        print(f"⚠️ Warn: Database unavailable, skipping (Error: {e})")
        yield None
        return

    try:
        yield db
    finally:
        db.close()
