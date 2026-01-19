from app.db.session import get_engine
from app.db.base import Base

# Import models so metadata is registered
from app import models  # noqa: F401


def init_db() -> None:
    engine = get_engine()
    Base.metadata.create_all(bind=engine)


if __name__ == "__main__":
    init_db()
    print("DB tables created")
