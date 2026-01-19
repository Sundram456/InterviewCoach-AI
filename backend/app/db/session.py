from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import sessionmaker

from app.settings import settings


_engine: Engine | None = None


def get_engine() -> Engine:
    global _engine
    if _engine is not None:
        return _engine

    if not settings.database_url or settings.database_url.lower().startswith("http"):
        raise RuntimeError("DATABASE_URL is not set or invalid (http)")

    connect_args = {}
    if "sqlite" in settings.database_url:
        connect_args["check_same_thread"] = False

    _engine = create_engine(settings.database_url, connect_args=connect_args, pool_pre_ping=True)
    return _engine


SessionLocal = sessionmaker(autocommit=False, autoflush=False)
