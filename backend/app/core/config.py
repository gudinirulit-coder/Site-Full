from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Параметры подключения к PostgreSQL (см. docker-compose, сервис postgres)."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql://autello:changeme@postgres:5432/autello"
    api_prefix: str = "/api"
    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24
    api_docs_enabled: bool = False


settings = Settings()
