import logging
from datetime import datetime, timezone
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models import Prompt, Execution, Evaluation
from app.schemas import (
    PromptCreate,
    PromptResponse,
    ExecuteRequest,
    ExecutionResponse,
    EvaluateRequest,
    EvaluationResponse,
)
from app.services.llm_service import llm_service
from app.services.metrics_service import metrics_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/v1", tags=["Prompts & Execution"])


# ── Prompt CRUD ───────────────────────────────────────────────

@router.post("/prompts", response_model=PromptResponse, status_code=201)
async def create_prompt(payload: PromptCreate, db: Session = Depends(get_db)):
    """Save a new prompt template."""
    prompt = Prompt(
        name=payload.name,
        system_prompt=payload.system_prompt,
        user_prompt=payload.user_prompt,
        description=payload.description,
        tags=payload.tags,
    )
    db.add(prompt)
    db.commit()
    db.refresh(prompt)
    return prompt


@router.get("/prompts", response_model=list[PromptResponse])
async def list_prompts(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    """List all saved prompt templates."""
    prompts = (
        db.query(Prompt)
        .order_by(desc(Prompt.created_at))
        .offset(skip)
        .limit(limit)
        .all()
    )
    return prompts


@router.get("/prompts/{prompt_id}", response_model=PromptResponse)
async def get_prompt(prompt_id: UUID, db: Session = Depends(get_db)):
    """Get a specific prompt by ID."""
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    return prompt


@router.delete("/prompts/{prompt_id}", status_code=204)
async def delete_prompt(prompt_id: UUID, db: Session = Depends(get_db)):
    """Delete a prompt template."""
    prompt = db.query(Prompt).filter(Prompt.id == prompt_id).first()
    if not prompt:
        raise HTTPException(status_code=404, detail="Prompt not found")
    db.delete(prompt)
    db.commit()
    return None


# ── Execution ─────────────────────────────────────────────────

@router.post("/execute", response_model=ExecutionResponse, status_code=201)
async def execute_prompt(payload: ExecuteRequest, db: Session = Depends(get_db)):
    """Execute a prompt against the configured LLM."""
    # Run the LLM call
    result = await llm_service.execute(
        user_prompt=payload.user_prompt,
        system_prompt=payload.system_prompt,
        model=payload.model,
        temperature=payload.temperature,
        max_tokens=payload.max_tokens,
    )

    # Persist execution record
    execution = Execution(
        prompt_id=payload.prompt_id,
        model=result["model"],
        system_prompt=payload.system_prompt,
        user_prompt=payload.user_prompt,
        response=result["response"],
        status=result["status"],
        error_message=result["error_message"],
        latency_ms=result["latency_ms"],
        prompt_tokens=result["prompt_tokens"],
        completion_tokens=result["completion_tokens"],
        total_tokens=result["total_tokens"],
        temperature=payload.temperature,
        max_tokens=payload.max_tokens,
    )
    db.add(execution)
    db.commit()
    db.refresh(execution)

    # Push metrics to observability service (fire-and-forget)
    try:
        await metrics_service.push_metric({
            "execution_id": str(execution.id),
            "model": result["model"],
            "status": result["status"],
            "latency_ms": result["latency_ms"],
            "prompt_tokens": result["prompt_tokens"],
            "completion_tokens": result["completion_tokens"],
            "total_tokens": result["total_tokens"],
            "temperature": payload.temperature,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })
        await metrics_service.push_log({
            "execution_id": str(execution.id),
            "level": "info" if result["status"] == "success" else "error",
            "message": f"Executed prompt against {result['model']}",
            "model": result["model"],
            "status": result["status"],
            "latency_ms": result["latency_ms"],
            "total_tokens": result["total_tokens"],
            "error_message": result["error_message"],
            "user_prompt_preview": payload.user_prompt[:200],
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })
    except Exception as e:
        logger.warning(f"Non-critical: failed to push to observability: {e}")

    return execution


@router.get("/executions", response_model=list[ExecutionResponse])
async def list_executions(skip: int = 0, limit: int = 50, db: Session = Depends(get_db)):
    """List execution history."""
    executions = (
        db.query(Execution)
        .order_by(desc(Execution.created_at))
        .offset(skip)
        .limit(limit)
        .all()
    )
    return executions


@router.get("/executions/{execution_id}", response_model=ExecutionResponse)
async def get_execution(execution_id: UUID, db: Session = Depends(get_db)):
    """Get a specific execution by ID."""
    execution = db.query(Execution).filter(Execution.id == execution_id).first()
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    return execution


# ── Evaluation ────────────────────────────────────────────────

@router.post("/evaluate", response_model=list[EvaluationResponse], status_code=201)
async def evaluate_execution(payload: EvaluateRequest, db: Session = Depends(get_db)):
    """Run a simple LLM-based evaluation on an execution."""
    execution = db.query(Execution).filter(Execution.id == payload.execution_id).first()
    if not execution:
        raise HTTPException(status_code=404, detail="Execution not found")
    if execution.status != "success":
        raise HTTPException(status_code=400, detail="Can only evaluate successful executions")

    evaluations = []
    for criteria in payload.criteria:
        eval_prompt = f"""You are an AI evaluation judge. Rate the following AI response on the criteria of "{criteria}".

User Prompt: {execution.user_prompt}
AI Response: {execution.response}

Provide a score from 0.0 to 1.0 and a brief reasoning.
Respond ONLY in this exact format:
SCORE: <number>
REASONING: <brief explanation>"""

        result = await llm_service.execute(
            user_prompt=eval_prompt,
            system_prompt="You are a strict but fair AI evaluation judge. Always respond in the exact format requested.",
            temperature=0.3,
            max_tokens=256,
        )

        # Parse score from response
        score = 0.5
        reasoning = result.get("response", "Evaluation failed")
        if result["status"] == "success" and result["response"]:
            lines = result["response"].strip().split("\n")
            for line in lines:
                if line.upper().startswith("SCORE:"):
                    try:
                        score = float(line.split(":")[1].strip())
                        score = max(0.0, min(1.0, score))
                    except (ValueError, IndexError):
                        pass
                elif line.upper().startswith("REASONING:"):
                    reasoning = line.split(":", 1)[1].strip()

        evaluation = Evaluation(
            execution_id=payload.execution_id,
            criteria=criteria,
            score=score,
            reasoning=reasoning,
        )
        db.add(evaluation)
        evaluations.append(evaluation)

    db.commit()
    for e in evaluations:
        db.refresh(e)

    return evaluations


@router.get("/evaluations/{execution_id}", response_model=list[EvaluationResponse])
async def get_evaluations(execution_id: UUID, db: Session = Depends(get_db)):
    """Get evaluations for a specific execution."""
    evaluations = (
        db.query(Evaluation)
        .filter(Evaluation.execution_id == execution_id)
        .all()
    )
    return evaluations
