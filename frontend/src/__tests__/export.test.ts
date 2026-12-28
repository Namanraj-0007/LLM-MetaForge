import { describe, expect, it, vi } from 'vitest';
import { copyTextSafely, formatMarkdownExport } from '@/lib/export';

describe('export and clipboard utilities', () => {
  it('formats Markdown export with prompt text', () => {
    const md = formatMarkdownExport('Role: Engineer\nTask: Build API');
    expect(md).toContain('# Optimized Prompt');
    expect(md).toContain('Role: Engineer');
  });

  it('returns error result when clipboard is empty', async () => {
    const res = await copyTextSafely('   ');
    expect(res.ok).toBe(false);
    expect(res.error).toBeDefined();
  });

  it('reports clipboard errors cleanly when both APIs fail', async () => {
    const originalClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error('Permission denied')),
      },
    });
    const originalExec = document.execCommand;
    document.execCommand = vi.fn().mockReturnValue(false);

    const res = await copyTextSafely('hello world');
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/clipboard/i);

    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: originalClipboard });
    document.execCommand = originalExec;
  });
});
