export type TaskCategory =
  | 'coding'
  | 'research'
  | 'education'
  | 'writing'
  | 'business'
  | 'data_analysis'
  | 'creative'
  | 'general';

export type StrategyName =
  | 'zero_shot'
  | 'one_shot'
  | 'few_shot'
  | 'role_prompting'
  | 'task_decomposition'
  | 'structured_output'
  | 'step_back'
  | 'self_critique'
  | 'comparative_analysis';

export type OutputFormat =
  | 'auto'
  | 'markdown'
  | 'plain_text'
  | 'json'
  | 'bullet_list'
  | 'step_by_step'
  | 'table';

export type StrategyMode = 'auto' | 'manual';

export interface OptimizeRequestPayload {
  description: string;
  role: string;
  auto_detect_role: boolean;
  context?: string;
  constraints?: string;
  output_format: OutputFormat;
  strategy_mode: StrategyMode;
  selected_strategies: StrategyName[];
  enable_refinement: boolean;
}

export interface ClassificationResult {
  category: TaskCategory;
  detected_role: string;
  role_source: 'user' | 'auto';
  intent_summary: string;
  confidence: number;
}

export interface CriterionScores {
  clarity: number;
  specificity: number;
  context_completeness: number;
  constraint_coverage: number;
  output_structure: number;
  intent_preservation: number;
}

export interface EvaluationResult {
  status: 'evaluated' | 'unavailable';
  is_estimated: boolean;
  disclaimer: string;
  original_scores: CriterionScores | null;
  optimized_scores: CriterionScores | null;
  original_score: number | null;
  optimized_score: number | null;
  improvement_pct: number | null;
  winner: 'original' | 'optimized' | 'tie' | null;
  feedback: string;
  strengths: string[];
  weaknesses: string[];
  error_reason: string | null;
}

export interface RefinementInfo {
  attempted: boolean;
  iterations: number;
  improved: boolean;
  reason: string;
  previous_score: number | null;
  final_score: number | null;
}

export interface TokenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface PipelineStepStatus {
  step: string;
  status: 'completed' | 'skipped' | 'fallback' | 'unavailable';
  detail: string;
}

export interface PipelineMetrics {
  latency_ms: number;
  llm_calls: number;
  token_usage: TokenUsage | null;
  model: string;
  request_id: string;
  original_length: number;
  optimized_length: number;
}

export interface OptimizeResponse {
  optimized_prompt: string;
  original_prompt: string;
  classification: ClassificationResult;
  strategy_used: StrategyName[];
  strategy_reason: string;
  strategy_confidence: number;
  strategy_mode: StrategyMode;
  evaluation: EvaluationResult;
  refinement: RefinementInfo;
  metrics: PipelineMetrics;
  pipeline_steps: PipelineStepStatus[];
}

export interface ApiErrorPayload {
  error_code: string;
  message: string;
  detail?: string | null;
  request_id?: string | null;
  retryable?: boolean;
}

export interface ReadinessResponse {
  status: 'ready' | 'not_ready';
  llm_configured: boolean;
  provider: string;
  model: string;
  message?: string;
}

export interface PublicConfigResponse {
  version: string;
  llm_configured: boolean;
  provider: string;
  model: string;
  limits: {
    max_description_chars: number;
    max_context_chars: number;
    max_constraints_chars: number;
    max_role_chars: number;
    max_strategies: number;
    rate_limit_per_minute: number;
  };
  categories: TaskCategory[];
  output_formats: OutputFormat[];
  strategies: { id: StrategyName; description: string }[];
}

export interface PromptVersion {
  id: string;
  createdAt: string;
  optimizedPrompt: string;
  strategyUsed: StrategyName[];
  evaluation: EvaluationResult;
  metrics: PipelineMetrics;
  refinement: RefinementInfo;
  note?: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  category: TaskCategory;
  role: string;
  autoDetectRole: boolean;
  description: string;
  context: string;
  constraints: string;
  outputFormat: OutputFormat;
  strategyMode: StrategyMode;
  selectedStrategies: StrategyName[];
  versions: PromptVersion[];
}

export interface PromptTemplate {
  id: string;
  title: string;
  category: TaskCategory;
  role: string;
  summary: string;
  description: string;
  context: string;
  constraints: string;
  outputFormat: OutputFormat;
  recommendedStrategies: StrategyName[];
}

export const STRATEGY_LABELS: Record<StrategyName, string> = {
  zero_shot: 'Zero-Shot',
  one_shot: 'One-Shot',
  few_shot: 'Few-Shot',
  role_prompting: 'Role Prompting',
  task_decomposition: 'Task Decomposition',
  structured_output: 'Structured Output',
  step_back: 'Step-Back',
  self_critique: 'Self-Critique',
  comparative_analysis: 'Comparative Analysis',
};

export const CATEGORY_LABELS: Record<TaskCategory, string> = {
  coding: 'Software Engineering',
  research: 'Research',
  education: 'Education',
  writing: 'Writing',
  business: 'Business',
  data_analysis: 'Data Analysis',
  creative: 'Creative',
  general: 'General',
};

export const OUTPUT_FORMAT_LABELS: Record<OutputFormat, string> = {
  auto: 'Auto (Recommended)',
  markdown: 'Markdown',
  plain_text: 'Plain Text',
  json: 'JSON Schema',
  bullet_list: 'Bullet List',
  step_by_step: 'Step-by-Step Plan',
  table: 'Comparison Table',
};

export const CRITERION_LABELS: Record<keyof CriterionScores, string> = {
  clarity: 'Clarity',
  specificity: 'Specificity',
  context_completeness: 'Context Completeness',
  constraint_coverage: 'Constraint Coverage',
  output_structure: 'Output Structure',
  intent_preservation: 'Intent Preservation',
};
