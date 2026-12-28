// LLM MetaForge — Intelligent Meta-Prompt Optimization System
// Developed by Namandip Raj | Based on open-source LLM-Based-Meta-Prompt-Optimization-System (Apache-2.0)

import type { OptimizeResponse } from '@/types/prompt';

export interface ClipboardResult {
  ok: boolean;
  error?: string;
}

export async function copyTextSafely(text: string): Promise<ClipboardResult> {
  if (!text || !text.trim()) {
    return { ok: false, error: 'Nothing to copy.' };
  }

  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    }
  } catch {
    // Fall back to legacy execCommand path if clipboard API is denied
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    if (success) {
      return { ok: true };
    }
    return { ok: false, error: 'Clipboard access was blocked by the browser. Select the text and copy manually.' };
  } catch {
    return { ok: false, error: 'Unable to access clipboard. Select the text and copy manually.' };
  }
}

function sanitizeFilename(base: string): string {
  const slug = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'optimized-prompt';
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function formatMarkdownExport(promptText: string, meta?: OptimizeResponse | null): string {
  const lines: string[] = ['# Optimized Prompt', '', promptText.trim(), ''];

  if (meta) {
    lines.push('---', '', '## Optimization Metadata', '');
    lines.push(`- **Category:** ${meta.classification.category}`);
    lines.push(`- **Target Role:** ${meta.classification.detected_role} (${meta.classification.role_source})`);
    lines.push(`- **Strategies:** ${meta.strategy_used.join(', ')}`);
    lines.push(`- **Strategy Rationale:** ${meta.strategy_reason}`);
    if (meta.evaluation.status === 'evaluated') {
      lines.push(
        `- **Estimated Score:** ${meta.evaluation.original_score ?? 'N/A'} → ${meta.evaluation.optimized_score ?? 'N/A'} / 100 (${meta.evaluation.improvement_pct ?? 0}%)`,
      );
      lines.push(`- **Evaluation Note:** ${meta.evaluation.disclaimer}`);
    }
    lines.push(`- **Model:** ${meta.metrics.model}`);
    lines.push(`- **Latency:** ${meta.metrics.latency_ms} ms`);
    if (meta.metrics.token_usage) {
      lines.push(`- **Tokens:** ${meta.metrics.token_usage.total_tokens}`);
    }
  }

  lines.push('', '---', '', '*Generated with LLM MetaForge · Developed by Namandip Raj*');
  return `${lines.join('\n')}\n`;
}

export function downloadPromptAsMarkdown(
  promptText: string,
  titleBase: string,
  meta?: OptimizeResponse | null,
): void {
  const content = formatMarkdownExport(promptText, meta);
  triggerDownload(content, `${sanitizeFilename(titleBase)}.md`, 'text/markdown;charset=utf-8');
}

export function downloadPromptAsText(promptText: string, titleBase: string): void {
  triggerDownload(`${promptText.trim()}\n`, `${sanitizeFilename(titleBase)}.txt`, 'text/plain;charset=utf-8');
}
