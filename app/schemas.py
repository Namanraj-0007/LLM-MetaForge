from __future__ import annotations

from enum import Enum
from typing import Literal
from pydantic import BaseModel, Field, field_validator, model_validator


class TaskCategory(str, Enum):
    CODING = "coding"
    RESEARCH = "research"
    EDUCATION = "education"
    WRITING = "writing"
    BUSINESS = "business"
    DATA_ANALYSIS = "data_analysis"
    CREATIVE = "creative"
    GENERAL = "general"


class StrategyName(str, Enum):
    ZERO_SHOT = "zero_shot"
    ONE_SHOT = "one_shot"
    FEW_SHOT = "few_shot"
    ROLE_PROMPTING = "role_prompting"
    TASK_DECOMPOSITION = "task_decomposition"
    STRUCTURED_OUTPUT = "structured_output"
    STEP_BACK = "step_back"
    SELF_CRITIQUE = "self_critique"
    COMPARATIVE_ANALYSIS = "comparative_analysis"


STRATEGY_DESCRIPTIONS: dict[StrategyName, str] = {
    StrategyName.ZERO_SHOT: "Direct, unambiguous instruction without examples for straightforward tasks.",
    StrategyName.ONE_SHOT: "Single representative example to anchor tone, depth, and formatting.",
    StrategyName.FEW_SHOT: "Multiple compact input-output patterns to stabilize structure and style.",
    StrategyName.ROLE_PROMPTING: "Domain-specific expert persona calibrated to the user's target audience.",
    StrategyName.TASK_DECOMPOSITION: "Breaks complex goals into ordered, verifiable sub-steps with brief reasoning summaries.",
    StrategyName.STRUCTURED_OUTPUT: "Enforces deterministic headings, schemas, tables, or markdown templates.",
    StrategyName.STEP_BACK: "Frames core principles or context before executing the concrete task.",
    StrategyName.SELF_CRITIQUE: "Prompts a final verification check against requirements and edge cases.",
    StrategyName.COMPARATIVE_ANALYSIS: "Evaluates trade-offs and alternatives with explicit criteria.",
}


class OutputFormat(str, Enum):
    AUTO = "auto"
    MARKDOWN = "markdown"
    PLAIN_TEXT = "plain_text"
    JSON = "json"
    BULLET_LIST = "bullet_list"
    STEP_BY_STEP = "step_by_step"
    TABLE = "table"


class OptimizeRequest(BaseModel):
    description: str = Field(..., min_length=1, max_length=4000, description="Task or concept to optimize into a prompt.")
    role: str = Field(default="auto", max_length=80, description="Target role or 'auto' for automatic detection.")
    auto_detect_role: bool = Field(default=False, description="Infer the most appropriate role when true or role is 'auto'.")
    context: str | None = Field(default=None, max_length=2000, description="Optional domain background or audience context.")
    constraints: str | None = Field(default=None, max_length=1500, description="Optional rules, length limits, or exclusions.")
    output_format: OutputFormat = Field(default=OutputFormat.AUTO, description="Desired output format of the generated prompt.")
    strategy_mode: Literal["auto", "manual"] = Field(default="auto", description="Automatic or manual strategy selection.")
    selected_strategies: list[StrategyName] = Field(default_factory=list, max_length=3, description="Strategies to apply when strategy_mode is 'manual'.")
    enable_refinement: bool = Field(default=True, description="Allow conditional self-refinement when score is below threshold.")

    @field_validator("description")
    @classmethod
    def validate_description(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Description cannot be empty or whitespace only.")
        return cleaned

    @field_validator("role")
    @classmethod
    def validate_role(cls, value: str) -> str:
        cleaned = value.strip()
        return cleaned or "auto"

    @field_validator("context", "constraints")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @model_validator(mode="after")
    def validate_manual_strategies(self) -> "OptimizeRequest":
        if self.strategy_mode == "manual" and not self.selected_strategies:
            raise ValueError("Select at least one strategy when strategy_mode is 'manual'.")
        # Deduplicate while preserving order
        seen: set[StrategyName] = set()
        unique: list[StrategyName] = []
        for s in self.selected_strategies:
            if s not in seen:
                seen.add(s)
                unique.append(s)
        self.selected_strategies = unique[:3]
        return self


class ClassificationResult(BaseModel):
    category: TaskCategory = TaskCategory.GENERAL
    detected_role: str = "generalist"
    role_source: Literal["user", "auto"] = "auto"
    intent_summary: str = Field(..., min_length=1, max_length=300)
    confidence: float = Field(default=0.5, ge=0.0, le=1.0)


class StrategySelection(BaseModel):
    strategies: list[StrategyName] = Field(..., min_length=1, max_length=3)
    reason: str = Field(..., min_length=1, max_length=400)
    confidence: float = Field(default=0.5, ge=0.0, le=1.0)
    mode: Literal["auto", "manual"] = "auto"


class CriterionScores(BaseModel):
    clarity: float = Field(..., ge=0.0, le=10.0)
    specificity: float = Field(..., ge=0.0, le=10.0)
    context_completeness: float = Field(..., ge=0.0, le=10.0)
    constraint_coverage: float = Field(..., ge=0.0, le=10.0)
    output_structure: float = Field(..., ge=0.0, le=10.0)
    intent_preservation: float = Field(..., ge=0.0, le=10.0)

    def overall_100(self) -> float:
        weighted = (
            self.clarity * 0.18
            + self.specificity * 0.18
            + self.context_completeness * 0.15
            + self.constraint_coverage * 0.14
            + self.output_structure * 0.17
            + self.intent_preservation * 0.18
        )
        return round(weighted * 10.0, 1)


class EvaluationResult(BaseModel):
    status: Literal["evaluated", "unavailable"] = "evaluated"
    is_estimated: bool = True
    disclaimer: str = "LLM-generated estimated assessment, not an objective benchmark."
    original_scores: CriterionScores | None = None
    optimized_scores: CriterionScores | None = None
    original_score: float | None = Field(default=None, ge=0.0, le=100.0)
    optimized_score: float | None = Field(default=None, ge=0.0, le=100.0)
    improvement_pct: float | None = None
    winner: Literal["original", "optimized", "tie"] | None = None
    feedback: str = ""
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)
    error_reason: str | None = None


class RefinementInfo(BaseModel):
    attempted: bool = False
    iterations: int = 0
    improved: bool = False
    reason: str = "Refinement not required."
    previous_score: float | None = None
    final_score: float | None = None


class TokenUsage(BaseModel):
    prompt_tokens: int = 0
    completion_tokens: int = 0
    total_tokens: int = 0


class PipelineStepStatus(BaseModel):
    step: str
    status: Literal["completed", "skipped", "fallback", "unavailable"]
    detail: str = ""


class PipelineMetrics(BaseModel):
    latency_ms: int
    llm_calls: int
    token_usage: TokenUsage | None = None
    model: str
    request_id: str
    original_length: int
    optimized_length: int


class OptimizeResponse(BaseModel):
    optimized_prompt: str
    original_prompt: str
    classification: ClassificationResult
    strategy_used: list[StrategyName]
    strategy_reason: str
    strategy_confidence: float = Field(ge=0.0, le=1.0)
    strategy_mode: Literal["auto", "manual"]
    evaluation: EvaluationResult
    refinement: RefinementInfo
    metrics: PipelineMetrics
    pipeline_steps: list[PipelineStepStatus]


class ErrorResponse(BaseModel):
    error_code: str
    message: str
    detail: str | None = None
    request_id: str | None = None
    retryable: bool = False
