from __future__ import annotations

import pytest
from app.config import get_settings
from app.schemas import OptimizeRequest
from app.services.pipeline import run_optimization_pipeline


@pytest.mark.live
def test_live_groq_optimization():
    """Real end-to-end test against Groq API. Skips cleanly when GROQ_API_KEY is unset."""
    cfg = get_settings()
    if not cfg.is_groq_configured:
        pytest.skip("GROQ_API_KEY is not configured; skipping live Groq integration test.")

    req = OptimizeRequest(
        description="Write a Python function to validate webhook HMAC signatures with constant-time comparison.",
        role="developer",
        output_format="markdown",
        enable_refinement=False,
    )
    resp = run_optimization_pipeline(req, request_id="live-test-001", settings=cfg)
    assert resp.optimized_prompt.strip()
    assert resp.metrics.llm_calls >= 3
    assert resp.classification.category.value in {"coding", "general"}
