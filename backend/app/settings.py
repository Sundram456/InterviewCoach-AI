from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=("backend/.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "dev"
    secret_key: str = "super-secret-random-key-change-in-prod"
    cors_origins: str = "http://localhost:3000"

    database_url: str = ""

    groq_api_key: str = ""
    gemini_api_key: str = ""

    supabase_url: str = ""
    supabase_key: str = ""


settings = Settings()
