# LLM MetaForge — Intelligent Meta-Prompt Optimization System
# Developed by Namandip Raj | Based on open-source LLM-Based-Meta-Prompt-Optimization-System (Apache-2.0)

from __future__ import annotations

import os
from dataclasses import dataclass, field
from functools import lru_cache
from dotenv import load_dotenv

load_dotenv()


def _get_int(name: str, default: int, minimum: int = 0) -> int:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return max(minimum, int(raw.strip()))
    except ValueError:
        return default


def _get_float(name: str, default: float, minimum: float = 0.0) -> float:
    raw = os.getenv(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return max(minimum, float(raw.strip()))
    except ValueError:
        return default


def _get_bool(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def _get_origins(name: str) -> list[str]:
    raw = os.getenv(name, "")
    if not raw.strip():
        return [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    return [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip() and origin.strip() != "*"]


@dataclass(frozen=True)
class Settings:
    groq_api_key: str = ""
    groq_model: str = "llama-3.1-8b-instant"
    groq_base_url: str = "https://api.groq.com/openai/v1"
    groq_timeout_seconds: float = 30.0
    groq_max_retries: int = 2
    app_env: str = "development"
    app_version: str = "2.0.0"
    allowed_origins: list[str] = field(default_factory=list)
    rate_limit_per_minute: int = 20
    max_description_chars: int = 4000
    max_context_chars: int = 2000
    max_constraints_chars: int = 1500
    max_role_chars: int = 80
    refinement_score_threshold: float = 72.0
    max_refinement_iterations: int = 1
    log_user_prompts: bool = False

    @property
    def is_groq_configured(self) -> bool:
        key = (self.groq_api_key or "").strip()
        if not key:
            return False
        placeholders = {"your_api_key_here", "your_groq_api_key_here", "changeme", "xxx"}
        return key.lower() not in placeholders

    @property
    def groq_chat_url(self) -> str:
        return f"{self.groq_base_url.rstrip('/')}/chat/completions"


def load_settings() -> Settings:
    return Settings(
        groq_api_key=os.getenv("GROQ_API_KEY", "").strip(),
        groq_model=os.getenv("GROQ_MODEL", "llama-3.1-8b-instant").strip() or "llama-3.1-8b-instant",
        groq_base_url=os.getenv("GROQ_BASE_URL", "https://api.groq.com/openai/v1").strip().rstrip("/"),
        groq_timeout_seconds=_get_float("GROQ_TIMEOUT_SECONDS", 30.0, minimum=2.0),
        groq_max_retries=_get_int("GROQ_MAX_RETRIES", 2, minimum=0),
        app_env=os.getenv("APP_ENV", "development").strip() or "development",
        app_version=os.getenv("APP_VERSION", "2.0.0").strip() or "2.0.0",
        allowed_origins=_get_origins("ALLOWED_ORIGINS"),
        rate_limit_per_minute=_get_int("RATE_LIMIT_PER_MINUTE", 20, minimum=1),
        max_description_chars=_get_int("MAX_DESCRIPTION_CHARS", 4000, minimum=100),
        max_context_chars=_get_int("MAX_CONTEXT_CHARS", 2000, minimum=100),
        max_constraints_chars=_get_int("MAX_CONSTRAINTS_CHARS", 1500, minimum=100),
        max_role_chars=_get_int("MAX_ROLE_CHARS", 80, minimum=10),
        refinement_score_threshold=_get_float("REFINEMENT_SCORE_THRESHOLD", 72.0, minimum=0.0),
        max_refinement_iterations=min(2, _get_int("MAX_REFINEMENT_ITERATIONS", 1, minimum=0)),
        log_user_prompts=_get_bool("LOG_USER_PROMPTS", False),
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return load_settings()
