from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # LLM Configuration
    llm_api_key: str = "sk-placeholder"
    llm_base_url: str = "https://openrouter.ai/api/v1"
    llm_default_model: str = "openai/gpt-4o-mini"

    # Database
    database_url: str = "postgresql://aiplatform:aiplatform_secret@postgres:5432/aiplatform_db"

    # Server
    ai_service_host: str = "0.0.0.0"
    ai_service_port: int = 8000

    # Observability Service
    observability_service_url: str = "http://observability-service:3001"

    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    return Settings()
