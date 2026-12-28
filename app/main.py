# LLM MetaForge — Intelligent Meta-Prompt Optimization System
# Developed by Namandip Raj | Based on open-source LLM-Based-Meta-Prompt-Optimization-System (Apache-2.0)

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.errors import LLMError
from app.middleware import RequestContextAndSecurityMiddleware, configure_logging
from app.routes import health, optimize
from app.services.llm_service import close_shared_http_client

configure_logging()
logger = logging.getLogger("llm_metaforge.app")


@asynccontextmanager
async def _lifespan(_: FastAPI):
    yield
    close_shared_http_client()


def create_app() -> FastAPI:
    cfg = get_settings()

    application = FastAPI(
        title="LLM MetaForge API",
        description=(
            "LLM MetaForge — Intelligent Meta-Prompt Optimization System. "
            "From raw intent to engineered prompts with task classification, strategy selection, "
            "rubric evaluation, and bounded refinement. Developed by Namandip Raj."
        ),
        version=cfg.app_version,
        lifespan=_lifespan,
    )

    # Middleware
    application.add_middleware(RequestContextAndSecurityMiddleware)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=cfg.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "X-Request-ID"],
    )

    # Consistent typed exception handlers
    @application.exception_handler(LLMError)
    async def llm_error_handler(request: Request, exc: LLMError) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        logger.warning(
            "llm_error_response",
            extra={
                "request_id": request_id,
                "error_code": exc.error_code,
                "status_code": exc.status_code,
                "retryable": exc.retryable,
            },
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error_code": exc.error_code,
                "message": exc.message,
                "detail": exc.detail,
                "request_id": request_id,
                "retryable": exc.retryable,
            },
        )

    @application.exception_handler(RequestValidationError)
    async def validation_error_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        first = exc.errors()[0] if exc.errors() else {}
        loc = ".".join(str(p) for p in first.get("loc", []) if p != "body")
        msg = first.get("msg", "Invalid request payload.")
        human_msg = f"{loc}: {msg}" if loc else msg
        return JSONResponse(
            status_code=422,
            content={
                "error_code": "validation_error",
                "message": human_msg,
                "detail": "Please review your input fields and try again.",
                "request_id": request_id,
                "retryable": False,
            },
        )

    @application.exception_handler(HTTPException)
    async def http_error_handler(request: Request, exc: HTTPException) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "error_code": f"http_{exc.status_code}",
                "message": str(exc.detail),
                "detail": None,
                "request_id": request_id,
                "retryable": exc.status_code >= 500,
            },
        )

    @application.exception_handler(Exception)
    async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
        request_id = getattr(request.state, "request_id", None)
        logger.error(
            "unhandled_exception",
            extra={"request_id": request_id, "exc_type": exc.__class__.__name__},
        )
        return JSONResponse(
            status_code=500,
            content={
                "error_code": "internal_server_error",
                "message": "An unexpected server error occurred.",
                "detail": None,
                "request_id": request_id,
                "retryable": True,
            },
        )

    @application.get("/", tags=["health"])
    def home() -> dict[str, str]:
        return {
            "service": "LLM MetaForge API",
            "message": "LLM MetaForge API is running",
            "tagline": "From raw intent to engineered prompts.",
            "developed_by": "Namandip Raj",
            "version": cfg.app_version,
            "docs": "/docs",
            "health": "/health",
            "ready": "/ready",
        }

    application.include_router(health.router)
    application.include_router(optimize.router, prefix="/api")

    return application


app = create_app()
