from __future__ import annotations

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from app.config import get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
def liveness() -> dict[str, str]:
    """Liveness check: confirms the FastAPI process is running."""
    cfg = get_settings()
    return {
        "status": "ok",
        "service": "llm-metaforge-api",
        "version": cfg.app_version,
    }


@router.get("/ready")
def readiness():
    """Readiness check: confirms required server-side LLM configuration is present."""
    cfg = get_settings()
    if not cfg.is_groq_configured:
        return JSONResponse(
            status_code=503,
            content={
                "status": "not_ready",
                "llm_configured": False,
                "provider": "groq",
                "model": cfg.groq_model,
                "message": "GROQ_API_KEY is missing or still set to a placeholder value.",
            },
        )
    return {
        "status": "ready",
        "llm_configured": True,
        "provider": "groq",
        "model": cfg.groq_model,
    }
