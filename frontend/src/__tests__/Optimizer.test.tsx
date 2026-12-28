import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import Optimizer from '@/components/Optimizer';

const mockSuccessPayload = {
  optimized_prompt: 'Role: Senior Python Engineer\n\nObjective: Build an async scraper.',
  original_prompt: 'Build a Python scraper',
  classification: {
    category: 'coding',
    detected_role: 'Senior Python Engineer',
    role_source: 'auto',
    intent_summary: 'Create an async web scraper.',
    confidence: 0.9,
  },
  strategy_used: ['role_prompting', 'structured_output'],
  strategy_reason: 'Best suited for technical specifications.',
  strategy_confidence: 0.87,
  strategy_mode: 'auto',
  evaluation: {
    status: 'evaluated',
    is_estimated: true,
    disclaimer: 'LLM-generated estimated assessment.',
    original_scores: {
      clarity: 5,
      specificity: 4,
      context_completeness: 3,
      constraint_coverage: 3,
      output_structure: 3,
      intent_preservation: 7,
    },
    optimized_scores: {
      clarity: 8.5,
      specificity: 8.5,
      context_completeness: 7.5,
      constraint_coverage: 8,
      output_structure: 9,
      intent_preservation: 9,
    },
    original_score: 42.1,
    optimized_score: 84.5,
    improvement_pct: 100.7,
    winner: 'optimized',
    feedback: 'Clear improvement in structure.',
    strengths: ['Explicit role'],
    weaknesses: ['Could clarify rate limit'],
    error_reason: null,
  },
  refinement: {
    attempted: false,
    iterations: 0,
    improved: false,
    reason: 'Above threshold.',
    previous_score: 84.5,
    final_score: 84.5,
  },
  metrics: {
    latency_ms: 910,
    llm_calls: 4,
    token_usage: { prompt_tokens: 400, completion_tokens: 250, total_tokens: 650 },
    model: 'llama-3.1-8b-instant',
    request_id: 'req-abc',
    original_length: 22,
    optimized_length: 63,
  },
  pipeline_steps: [],
};

function renderOptimizer() {
  return render(
    <MemoryRouter>
      <Optimizer />
    </MemoryRouter>,
  );
}

describe('Optimizer workspace', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('shows readiness notice when backend reports missing GROQ_API_KEY', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/ready')) {
        return new Response(
          JSON.stringify({
            status: 'not_ready',
            llm_configured: false,
            provider: 'groq',
            model: 'llama-3.1-8b-instant',
          }),
          { status: 503, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ limits: { max_description_chars: 4000, max_context_chars: 2000, max_constraints_chars: 1500, max_role_chars: 80 } }), { status: 200 });
    });

    renderOptimizer();
    expect(await screen.findByText(/Backend LLM credentials not configured/i)).toBeInTheDocument();
  });

  it('handles API errors cleanly, resets loading, and keeps Copy disabled', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/ready')) {
        return new Response(JSON.stringify({ status: 'ready', llm_configured: true, provider: 'groq', model: 'm' }), { status: 200 });
      }
      if (url.includes('/api/config')) {
        return new Response(JSON.stringify({ limits: { max_description_chars: 4000, max_context_chars: 2000, max_constraints_chars: 1500, max_role_chars: 80 } }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          error_code: 'llm_not_configured',
          message: 'GROQ_API_KEY is not configured on the server.',
          request_id: 'err-1',
          retryable: false,
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    });

    renderOptimizer();
    await user.type(screen.getByLabelText(/Task Description/i), 'Build a Python scraper');
    await user.click(screen.getByRole('button', { name: /^Generate Optimized Prompt$/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/GROQ_API_KEY is not configured/i);
    expect(screen.getByRole('button', { name: /Copy/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Generate Optimized Prompt$/i })).not.toBeDisabled();
  });

  it('renders optimized prompt, compare view, and estimated evaluation breakdown on success', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/ready')) {
        return new Response(JSON.stringify({ status: 'ready', llm_configured: true, provider: 'groq', model: 'm' }), { status: 200 });
      }
      if (url.includes('/api/config')) {
        return new Response(JSON.stringify({ limits: { max_description_chars: 4000, max_context_chars: 2000, max_constraints_chars: 1500, max_role_chars: 80 } }), { status: 200 });
      }
      return new Response(JSON.stringify(mockSuccessPayload), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });

    renderOptimizer();
    await user.type(screen.getByLabelText(/Task Description/i), 'Build a Python scraper');
    await user.click(screen.getByRole('button', { name: /^Generate Optimized Prompt$/i }));

    await waitFor(() => {
      expect(screen.getByDisplayValue(/Senior Python Engineer/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /Copy/i })).not.toBeDisabled();

    // Switch to Evaluation tab
    await user.click(screen.getByRole('tab', { name: /Evaluation/i }));
    expect(await screen.findByText(/Estimated assessment:/i)).toBeInTheDocument();
    expect(screen.getAllByText(/84\.5/).length).toBeGreaterThanOrEqual(2);

    // Switch to Compare tab
    await user.click(screen.getByRole('tab', { name: /Compare/i }));
    expect(screen.getByText(/Original Input/i)).toBeInTheDocument();
  });
});
