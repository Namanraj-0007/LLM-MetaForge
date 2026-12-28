from __future__ import annotations

from fastapi import APIRouter, HTTPException, Request
from app.config import get_settings
from app.errors import LLMError
from app.middleware import SlidingWindowRateLimiter, rate_limit_exceeded_response
from app.schemas import (
    OptimizeRequest,
    OptimizeResponse,
    OutputFormat,
    STRATEGY_DESCRIPTIONS,
    StrategyName,
    TaskCategory,
)
from app.services.pipeline import run_optimization_pipeline

router = APIRouter(tags=["optimize"])

_rate_limiter = SlidingWindowRateLimiter(max_requests=get_settings().rate_limit_per_minute, window_seconds=60)


def get_rate_limiter() -> SlidingWindowRateLimiter:
    return _rate_limiter


@router.get("/config")
def get_public_config() -> dict:
    """Return non-secret public capabilities and validation limits for the frontend."""
    cfg = get_settings()
    return {
        "version": cfg.app_version,
        "llm_configured": cfg.is_groq_configured,
        "provider": "groq",
        "model": cfg.groq_model,
        "limits": {
            "max_description_chars": cfg.max_description_chars,
            "max_context_chars": cfg.max_context_chars,
            "max_constraints_chars": cfg.max_constraints_chars,
            "max_role_chars": cfg.max_role_chars,
            "max_strategies": 3,
            "rate_limit_per_minute": cfg.rate_limit_per_minute,
        },
        "categories": [c.value for c in TaskCategory],
        "output_formats": [f.value for f in OutputFormat],
        "strategies": [
            {"id": s.value, "description": STRATEGY_DESCRIPTIONS[s]}
            for s in StrategyName
        ],
    }


@router.post("/optimize", response_model=OptimizeResponse)
def optimize_prompt(data: OptimizeRequest, request: Request):
    """Optimize a raw user prompt using classification, strategy selection, generation, evaluation, and refinement."""
    cfg = get_settings()
    request_id = getattr(request.state, "request_id", "unknown")

    # Enforce configured dynamic character limits beyond static schema ceilings
    if len(data.description) > cfg.max_description_chars:
        raise HTTPException(
            status_code=422,
            detail=f"Description exceeds maximum allowed length of {cfg.max_description_chars} characters.",
        )
    if data.context and len(data.context) > cfg.max_context_chars:
        raise HTTPException(
            status_code=422,
            detail=f"Context exceeds maximum allowed length of {cfg.max_context_chars} characters.",
        )
    if data.constraints and len(data.constraints) > cfg.max_constraints_chars:
        raise HTTPException(
            status_code=422,
            detail=f"Constraints exceed maximum allowed length of {cfg.max_constraints_chars} characters.",
        )

    # Apply per-IP sliding-window rate limit
    client_ip = request.client.host if request.client else "unknown"
    _rate_limiter.max_requests = cfg.rate_limit_per_minute
    allowed, retry_after = _rate_limiter.allow(client_ip)
    if not allowed:
        return rate_limit_exceeded_response(retry_after, request_id=request_id)

    try:
        return run_optimization_pipeline(data, request_id=request_id, settings=cfg)
    except LLMError:
        # Handled cleanly by the FastAPI LLMError exception handler in app.main
        raise
    except HTTPException:
        raise
