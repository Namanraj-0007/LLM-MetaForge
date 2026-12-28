import { beforeEach, describe, expect, it } from 'vitest';
import {
  deleteHistoryItem,
  duplicateHistoryItem,
  filterHistory,
  loadHistory,
  recordHistoryEntry,
  renameHistoryItem,
} from '@/lib/storage';
import type { OptimizeRequestPayload, OptimizeResponse } from '@/types/prompt';

const sampleRequest: OptimizeRequestPayload = {
  description: 'Design a rate limiter in Python with sliding window support.',
  role: 'developer',
  auto_detect_role: false,
  context: 'FastAPI microservice',
  constraints: 'Thread-safe, zero external dependencies',
  output_format: 'markdown',
  strategy_mode: 'auto',
  selected_strategies: [],
  enable_refinement: true,
};

const sampleResponse: OptimizeResponse = {
  optimized_prompt: 'Role: Senior Backend Engineer\n\nObjective: Design a thread-safe sliding-window rate limiter.',
  original_prompt: sampleRequest.description,
  classification: {
    category: 'coding',
    detected_role: 'developer',
    role_source: 'user',
    intent_summary: 'Design a Python rate limiter.',
    confidence: 0.91,
  },
  strategy_used: ['role_prompting', 'structured_output'],
  strategy_reason: 'Clear engineering structure.',
  strategy_confidence: 0.88,
  strategy_mode: 'auto',
  evaluation: {
    status: 'evaluated',
    is_estimated: true,
    disclaimer: 'Estimated assessment.',
    original_scores: {
      clarity: 5,
      specificity: 4,
      context_completeness: 4,
      constraint_coverage: 4,
      output_structure: 3,
      intent_preservation: 7,
    },
    optimized_scores: {
      clarity: 8.5,
      specificity: 8.5,
      context_completeness: 8,
      constraint_coverage: 8,
      output_structure: 9,
      intent_preservation: 9,
    },
    original_score: 45,
    optimized_score: 85.1,
    improvement_pct: 89.1,
    winner: 'optimized',
    feedback: 'Substantially stronger structure.',
    strengths: ['Clear persona'],
    weaknesses: [],
    error_reason: null,
  },
  refinement: {
    attempted: false,
    iterations: 0,
    improved: false,
    reason: 'Above threshold',
    previous_score: 85.1,
    final_score: 85.1,
  },
  metrics: {
    latency_ms: 820,
    llm_calls: 4,
    token_usage: { prompt_tokens: 300, completion_tokens: 200, total_tokens: 500 },
    model: 'llama-3.1-8b-instant',
    request_id: 'req-123',
    original_length: 60,
    optimized_length: 92,
  },
  pipeline_steps: [],
};

describe('prompt history storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists, versions, renames, duplicates, filters, and deletes entries', () => {
    const first = recordHistoryEntry([], sampleRequest, sampleResponse);
    expect(first.saved).toBe(true);
    expect(loadHistory()).toHaveLength(1);

    // Adding a new version to the same entry
    const updated = recordHistoryEntry(first.items, sampleRequest, sampleResponse, {
      existingId: first.entryId,
      optimizedPromptOverride: 'Edited prompt v2',
      note: 'Edited version',
    });
    expect(updated.items).toHaveLength(1);
    expect(updated.items[0].versions).toHaveLength(2);
    expect(updated.items[0].versions[0].optimizedPrompt).toBe('Edited prompt v2');

    // Rename
    const renamed = renameHistoryItem(updated.items, first.entryId, 'API Rate Limiter');
    expect(renamed[0].title).toBe('API Rate Limiter');

    // Duplicate
    const duplicated = duplicateHistoryItem(renamed, first.entryId);
    expect(duplicated).toHaveLength(2);
    expect(duplicated[0].title).toContain('(Copy)');

    // Search & filter
    expect(filterHistory(duplicated, 'limiter', 'coding')).toHaveLength(2);
    expect(filterHistory(duplicated, 'limiter', 'education')).toHaveLength(0);

    // Delete
    const afterDelete = deleteHistoryItem(duplicated, duplicated[0].id);
    expect(afterDelete).toHaveLength(1);
  });

  it('handles corrupted localStorage safely', () => {
    window.localStorage.setItem('llm_metaforge_history_v1', '{not json');
    expect(loadHistory()).toEqual([]);
  });
});
