# LLM MetaForge — Intelligent Meta-Prompt Optimization System
# Developed by Namandip Raj | Based on open-source LLM-Based-Meta-Prompt-Optimization-System (Apache-2.0)

from __future__ import annotations

import logging
import time

from app.config import Settings, get_settings
from app.errors import LLMError
from app.schemas import (
    OptimizeRequest,
    OptimizeResponse,
    PipelineMetrics,
    PipelineStepStatus,
    RefinementInfo,
)
from app.services.basic_prompt import generate_basic_prompt
from app.services.evaluator import evaluate_prompts
from app.services.llm_service import LLMCallTracker
from app.services.prompt_engine import generate_advanced_prompt
from app.services.refinement import refine_prompt
from app.services.strategy_selector import select_strategy
from app.services.task_analyzer import analyze_task

logger = logging.getLogger("llm_metaforge.pipeline")


def run_optimization_pipeline(
    request: OptimizeRequest,
    *,
    request_id: str,
    settings: Settings | None = None,
) -> OptimizeResponse:
    """Execute the 7-stage prompt optimization pipeline with bounded refinement."""
    cfg = settings or get_settings()
    start_ns = time.perf_counter_ns()
    tracker = LLMCallTracker(model_used=cfg.groq_model)
    steps: list[PipelineStepStatus] = []

    clean_description = request.description.strip()
    if cfg.log_user_prompts:
        logger.info("pipeline_started", extra={"request_id": request_id, "desc_len": len(clean_description)})
    else:
        logger.info(
            "pipeline_started",
            extra={
                "request_id": request_id,
                "desc_len": len(clean_description),
                "strategy_mode": request.strategy_mode,
                "output_format": request.output_format.value,
            },
        )

    # Step 1: Task & Intent Classification + Role Detection
    classification, class_fallback = analyze_task(
        clean_description,
        request.role,
        auto_detect_role=request.auto_detect_role,
        context=request.context,
        tracker=tracker,
    )
    steps.append(
        PipelineStepStatus(
            step="classification",
            status="fallback" if class_fallback else "completed",
            detail=f"{classification.category.value} · {classification.detected_role}",
        )
    )

    # Step 2: Strategy Selection (skipped LLM call when manual mode)
    strategy_sel, strat_fallback = select_strategy(
        clean_description,
        classification,
        context=request.context,
        constraints=request.constraints,
        strategy_mode=request.strategy_mode,
        manual_strategies=request.selected_strategies,
        tracker=tracker,
    )
    steps.append(
        PipelineStepStatus(
            step="strategy_selection",
            status="skipped" if request.strategy_mode == "manual" else ("fallback" if strat_fallback else "completed"),
            detail=", ".join(s.value for s in strategy_sel.strategies),
        )
    )

    # Step 3: Baseline & Context-Aware Prompt Construction
    original_prompt = generate_basic_prompt(
        clean_description,
        context=request.context,
        constraints=request.constraints,
    )
    best_prompt = generate_advanced_prompt(
        clean_description,
        classification,
        strategy_sel.strategies,
        context=request.context,
        constraints=request.constraints,
        output_format=request.output_format,
        tracker=tracker,
    )
    steps.append(
        PipelineStepStatus(
            step="prompt_construction",
            status="completed",
            detail=f"{len(best_prompt)} chars generated",
        )
    )

    # Step 4: Structured 6-Criterion Quality Evaluation
    best_eval = evaluate_prompts(
        clean_description,
        original_prompt,
        best_prompt,
        context=request.context,
        constraints=request.constraints,
        tracker=tracker,
    )
    steps.append(
        PipelineStepStatus(
            step="evaluation",
            status="completed" if best_eval.status == "evaluated" else "unavailable",
            detail=(
                f"Estimated {best_eval.optimized_score}/100"
                if best_eval.status == "evaluated" and best_eval.optimized_score is not None
                else (best_eval.error_reason or "Evaluation unavailable")
            ),
        )
    )

    # Steps 5 & 6: Bounded Conditional Refinement + Re-evaluation
    refinement_info = RefinementInfo(
        attempted=False,
        iterations=0,
        improved=False,
        reason="Refinement skipped.",
        previous_score=best_eval.optimized_score,
        final_score=best_eval.optimized_score,
    )

    should_refine = (
        request.enable_refinement
        and cfg.max_refinement_iterations > 0
        and best_eval.status == "evaluated"
        and best_eval.optimized_score is not None
        and best_eval.optimized_score < cfg.refinement_score_threshold
    )

    if should_refine:
        prev_score = best_eval.optimized_score
        refinement_info.attempted = True
        refinement_info.previous_score = prev_score

        for iteration in range(1, cfg.max_refinement_iterations + 1):
            try:
                candidate_prompt = refine_prompt(
                    clean_description,
                    best_prompt,
                    classification,
                    best_eval.feedback,
                    best_eval.weaknesses,
                    context=request.context,
                    constraints=request.constraints,
                    output_format=request.output_format,
                    tracker=tracker,
                )
            except LLMError as exc:
                logger.warning("refinement_failed", extra={"error_code": exc.error_code})
                refinement_info.reason = f"Refinement could not complete ({exc.error_code}); kept initial prompt."
                steps.append(PipelineStepStatus(step="refinement", status="unavailable", detail=exc.error_code))
                break

            refinement_info.iterations = iteration
            candidate_eval = evaluate_prompts(
                clean_description,
                original_prompt,
                candidate_prompt,
                context=request.context,
                constraints=request.constraints,
                tracker=tracker,
            )

            if (
                candidate_eval.status == "evaluated"
                and candidate_eval.optimized_score is not None
                and best_eval.optimized_score is not None
                and candidate_eval.optimized_score > best_eval.optimized_score
            ):
                best_prompt = candidate_prompt
                best_eval = candidate_eval
                refinement_info.improved = True
                refinement_info.final_score = candidate_eval.optimized_score
                refinement_info.reason = (
                    f"Refined prompt improved estimated score from {prev_score} to {candidate_eval.optimized_score}."
                )
                steps.append(
                    PipelineStepStatus(
                        step="refinement",
                        status="completed",
                        detail=f"Improved {prev_score} → {candidate_eval.optimized_score}",
                    )
                )
                if candidate_eval.optimized_score >= cfg.refinement_score_threshold:
                    break
            else:
                refinement_info.final_score = best_eval.optimized_score
                refinement_info.reason = (
                    "Refined candidate did not exceed the initial estimated score; kept the higher-scoring draft."
                )
                steps.append(
                    PipelineStepStatus(
                        step="refinement",
                        status="completed",
                        detail="Kept higher-scoring initial draft",
                    )
                )
                break
    elif not request.enable_refinement:
        refinement_info.reason = "Self-refinement disabled by user."
        steps.append(PipelineStepStatus(step="refinement", status="skipped", detail="Disabled"))
    elif best_eval.status != "evaluated":
        refinement_info.reason = "Skipped because initial evaluation was unavailable."
        steps.append(PipelineStepStatus(step="refinement", status="skipped", detail="Evaluation unavailable"))
    else:
        refinement_info.reason = (
            f"Initial estimated score ({best_eval.optimized_score}) met threshold ({cfg.refinement_score_threshold:.0f})."
        )
        steps.append(PipelineStepStatus(step="refinement", status="skipped", detail="Score above threshold"))

    latency_ms = int((time.perf_counter_ns() - start_ns) / 1_000_000)

    metrics = PipelineMetrics(
        latency_ms=latency_ms,
        llm_calls=tracker.calls,
        token_usage=tracker.to_token_usage(),
        model=tracker.model_used or cfg.groq_model,
        request_id=request_id,
        original_length=len(original_prompt),
        optimized_length=len(best_prompt),
    )

    return OptimizeResponse(
        optimized_prompt=best_prompt,
        original_prompt=original_prompt,
        classification=classification,
        strategy_used=strategy_sel.strategies,
        strategy_reason=strategy_sel.reason,
        strategy_confidence=strategy_sel.confidence,
        strategy_mode=strategy_sel.mode,
        evaluation=best_eval,
        refinement=refinement_info,
        metrics=metrics,
        pipeline_steps=steps,
    )
