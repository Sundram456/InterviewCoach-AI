from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.sessions import SessionMiddleware

from app.settings import settings
from app.routers import router


def create_app() -> FastAPI:
    app = FastAPI(title="InterviewCoach AI API", version="0.1.0")

    origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]

    # Dev UX: allow any origin (any localhost port, any tool) without credentials.
    # Prod UX: require explicit allow-list.
    # Always use explicit allowed origins with credentials support for Auth.
    # This is safer and required for cookies/auth headers in many contexts.
    if not origins:
        origins = ["http://localhost:3000"]

    app.add_middleware(
        SessionMiddleware,
        secret_key=settings.secret_key,
        https_only=False,  # Set True in prod with HTTPS
        same_site="lax",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Create tables if using local DB (SQLAlchemy)
    try:
        from app.db.base import Base
        from app.db.session import get_engine
        engine = get_engine()
        Base.metadata.create_all(bind=engine)
        print("✅ Local database tables created.")
    except Exception as e:
        print(f"⚠️ Local DB setup skipped or failed: {e}")

    app.include_router(router)

    @app.post("/logout")
    async def logout(request: Request):
        request.session.clear()
        return {"message": "Logged out"}

    return app


app = create_app()
