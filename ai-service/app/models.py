import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Text, Float, Integer, DateTime, JSON
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base


class Prompt(Base):
    """Saved prompt templates."""
    __tablename__ = "prompts"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    system_prompt = Column(Text, nullable=True)
    user_prompt = Column(Text, nullable=False)
    description = Column(Text, nullable=True)
    tags = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))


class Execution(Base):
    """Record of each prompt execution against an LLM."""
    __tablename__ = "executions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    prompt_id = Column(UUID(as_uuid=True), nullable=True)  # nullable for ad-hoc executions
    model = Column(String(255), nullable=False)
    system_prompt = Column(Text, nullable=True)
    user_prompt = Column(Text, nullable=False)
    response = Column(Text, nullable=True)
    status = Column(String(50), default="pending")  # pending, success, error
    error_message = Column(Text, nullable=True)

    # Metrics
    latency_ms = Column(Float, nullable=True)
    prompt_tokens = Column(Integer, nullable=True)
    completion_tokens = Column(Integer, nullable=True)
    total_tokens = Column(Integer, nullable=True)
    temperature = Column(Float, default=0.7)
    max_tokens = Column(Integer, default=1024)

    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))


class Evaluation(Base):
    """Simple evaluation scores for an execution."""
    __tablename__ = "evaluations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    execution_id = Column(UUID(as_uuid=True), nullable=False)
    criteria = Column(String(100), nullable=False)  # relevance, coherence, helpfulness
    score = Column(Float, nullable=False)  # 0.0 - 1.0
    reasoning = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
