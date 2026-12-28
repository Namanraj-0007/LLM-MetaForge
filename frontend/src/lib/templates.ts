import type { PromptTemplate } from '@/types/prompt';

export const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: 'swe-pr-review',
    title: 'Code Review & Architecture Audit',
    category: 'coding',
    role: 'Senior Staff Engineer',
    summary: 'Structured pull-request review focused on correctness, security, and maintainability.',
    description:
      'Review a backend API pull request for correctness bugs, security vulnerabilities, race conditions, and maintainability issues, proposing concrete minimal patches.',
    context: 'Python FastAPI service running behind a reverse proxy with PostgreSQL persistence and strict latency budgets.',
    constraints: 'Prioritize findings by severity (Critical/High/Medium/Low). Avoid style nitpicks. Provide exact fix snippets only for verified issues.',
    outputFormat: 'markdown',
    recommendedStrategies: ['role_prompting', 'task_decomposition', 'structured_output'],
  },
  {
    id: 'research-lit-synthesis',
    title: 'Literature Synthesis Matrix',
    category: 'research',
    role: 'Research Analyst',
    summary: 'Synthesize technical papers into verified findings, gaps, and methodological trade-offs.',
    description:
      'Compare recent retrieval-augmented generation (RAG) evaluation methodologies across accuracy, faithfulness, latency, and dataset bias.',
    context: 'Preparing a technical briefing for applied ML engineers choosing an evaluation harness.',
    constraints: 'Distinguish verified claims from open research questions. Do not invent citations or benchmark numbers.',
    outputFormat: 'table',
    recommendedStrategies: ['step_back', 'comparative_analysis', 'structured_output'],
  },
  {
    id: 'edu-concept-builder',
    title: 'Progressive Concept Explainer',
    category: 'education',
    role: 'Student',
    summary: 'Clear mental model building with intuitive analogies, worked examples, and quick self-checks.',
    description:
      'Explain how consistent hashing works in distributed systems, starting from a simple load-balancing problem up to virtual nodes and rebalancing trade-offs.',
    context: 'Undergraduate computer science student familiar with hash maps and basic client-server networking.',
    constraints: 'Keep explanations concrete, include one small worked example, and end with 3 short self-check questions.',
    outputFormat: 'step_by_step',
    recommendedStrategies: ['role_prompting', 'step_back', 'few_shot'],
  },
  {
    id: 'data-churn-analysis',
    title: 'Retention & Churn Diagnostics',
    category: 'data_analysis',
    role: 'Senior Data Analyst',
    summary: 'Rigorous exploratory analysis plan covering data quality, cohort segmentation, and caveats.',
    description:
      'Design a data analysis plan to diagnose why 90-day SaaS customer churn rose from 4.2% to 6.8% over the past two quarters.',
    context: 'B2B subscription dataset containing billing events, feature usage telemetry, and support ticket tags.',
    constraints: 'Start with data validation checks. Separate correlation from causation. Highlight minimum sample size assumptions.',
    outputFormat: 'markdown',
    recommendedStrategies: ['task_decomposition', 'structured_output', 'self_critique'],
  },
  {
    id: 'content-tech-post',
    title: 'Technical Launch Article',
    category: 'writing',
    role: 'Developer Advocate',
    summary: 'Tight, non-promotional engineering blog outline and draft focused on reader value.',
    description:
      'Write a concise engineering blog post announcing a new streaming API endpoint, focusing on the problem solved, migration path, and latency trade-offs.',
    context: 'Experienced backend engineers reading our developer changelog; skeptical of marketing hype.',
    constraints: 'Under 900 words. Concrete before/after examples. Zero buzzwords or filler introductions.',
    outputFormat: 'markdown',
    recommendedStrategies: ['role_prompting', 'one_shot', 'self_critique'],
  },
  {
    id: 'biz-adr-decision',
    title: 'Build vs. Buy Executive Memo',
    category: 'business',
    role: 'Product Strategist',
    summary: 'Decision-ready memo comparing options across cost, risk, timeline, and reversibility.',
    description:
      'Draft an executive decision memo evaluating whether to build an internal prompt evaluation pipeline or purchase a managed observability platform.',
    context: 'Series A engineering org of 18 engineers shipping LLM features to enterprise customers.',
    constraints: 'One-page maximum. Include explicit cost/risk assumptions, a decision matrix, and a recommended next step.',
    outputFormat: 'table',
    recommendedStrategies: ['comparative_analysis', 'structured_output', 'self_critique'],
  },
];
