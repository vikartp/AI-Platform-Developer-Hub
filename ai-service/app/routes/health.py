from fastapi import APIRouter
from app.schemas import HealthResponse, LLMConfigResponse
from app.config import get_settings

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="healthy",
        service="ai-service",
        version="1.0.0",
    )


@router.get("/config", response_model=LLMConfigResponse)
async def get_llm_config():
    """Return current LLM configuration (without exposing the full API key)."""
    settings = get_settings()
    return LLMConfigResponse(
        base_url=settings.llm_base_url,
        default_model=settings.llm_default_model,
        api_key_set=bool(settings.llm_api_key and settings.llm_api_key != "sk-placeholder"),
    )
