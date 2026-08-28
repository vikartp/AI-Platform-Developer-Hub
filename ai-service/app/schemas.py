from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from uuid import UUID


# ── Prompt Schemas ────────────────────────────────────────────

class PromptCreate(BaseModel):
    name: str
    system_prompt: Optional[str] = None
    user_prompt: str
    description: Optional[str] = None
    tags: list[str] = []


class PromptResponse(BaseModel):
    id: UUID
    name: str
    system_prompt: Optional[str] = None
    user_prompt: str
    description: Optional[str] = None
    tags: list[str] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ── Execution Schemas ─────────────────────────────────────────

class ExecuteRequest(BaseModel):
    prompt_id: Optional[UUID] = None
    system_prompt: Optional[str] = None
    user_prompt: str
    model: Optional[str] = None  # falls back to LLM_DEFAULT_MODEL
    temperature: float = Field(default=0.7, ge=0.0, le=2.0)
    max_tokens: int = Field(default=1024, ge=1, le=128000)


class ExecutionResponse(BaseModel):
    id: UUID
    prompt_id: Optional[UUID] = None
    model: str
    system_prompt: Optional[str] = None
    user_prompt: str
    response: Optional[str] = None
    status: str
    error_message: Optional[str] = None
    latency_ms: Optional[float] = None
    prompt_tokens: Optional[int] = None
    completion_tokens: Optional[int] = None
    total_tokens: Optional[int] = None
    temperature: float
    max_tokens: int
    created_at: datetime

    class Config:
        from_attributes = True


# ── Evaluation Schemas ────────────────────────────────────────

class EvaluateRequest(BaseModel):
    execution_id: UUID
    criteria: list[str] = ["relevance", "coherence", "helpfulness"]


class EvaluationResponse(BaseModel):
    id: UUID
    execution_id: UUID
    criteria: str
    score: float
    reasoning: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ── Config / Health Schemas ───────────────────────────────────

class LLMConfigResponse(BaseModel):
    base_url: str
    default_model: str
    api_key_set: bool


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
