import type {
  HistoryItem,
  OptimizeRequestPayload,
  OptimizeResponse,
  PromptVersion,
} from '@/types/prompt';

export const HISTORY_STORAGE_KEY = 'llm_metaforge_history_v1';
const MAX_HISTORY_ITEMS = 60;
const MAX_VERSIONS_PER_ITEM = 10;

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function deriveTitle(description: string): string {
  const cleaned = description.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= 54) return cleaned || 'Untitled Prompt';
  return `${cleaned.slice(0, 51).trimEnd()}...`;
}

export function loadHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HistoryItem =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.description === 'string' &&
        Array.isArray(item.versions),
    );
  } catch {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]): boolean {
  try {
    const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    return false;
  }
}

export function createVersionFromResponse(
  response: OptimizeResponse,
  editedText?: string,
  note?: string,
): PromptVersion {
  return {
    id: generateId(),
    createdAt: new Date().toISOString(),
    optimizedPrompt: editedText ?? response.optimized_prompt,
    strategyUsed: response.strategy_used,
    evaluation: response.evaluation,
    metrics: response.metrics,
    refinement: response.refinement,
    note,
  };
}

export function recordHistoryEntry(
  existing: HistoryItem[],
  request: OptimizeRequestPayload,
  response: OptimizeResponse,
  options?: { existingId?: string | null; optimizedPromptOverride?: string; note?: string },
): { items: HistoryItem[]; entryId: string; saved: boolean } {
  const now = new Date().toISOString();
  const version = createVersionFromResponse(
    response,
    options?.optimizedPromptOverride,
    options?.note,
  );

  if (options?.existingId) {
    const idx = existing.findIndex((item) => item.id === options.existingId);
    if (idx !== -1) {
      const target = existing[idx];
      const updated: HistoryItem = {
        ...target,
        updatedAt: now,
        category: response.classification.category,
        role: request.role,
        autoDetectRole: request.auto_detect_role,
        description: request.description,
        context: request.context ?? '',
        constraints: request.constraints ?? '',
        outputFormat: request.output_format,
        strategyMode: request.strategy_mode,
        selectedStrategies: request.selected_strategies,
        versions: [version, ...target.versions].slice(0, MAX_VERSIONS_PER_ITEM),
      };
      const next = [updated, ...existing.filter((i) => i.id !== target.id)];
      return { items: next, entryId: updated.id, saved: saveHistory(next) };
    }
  }

  const newEntry: HistoryItem = {
    id: generateId(),
    title: deriveTitle(request.description),
    createdAt: now,
    updatedAt: now,
    category: response.classification.category,
    role: request.role,
    autoDetectRole: request.auto_detect_role,
    description: request.description,
    context: request.context ?? '',
    constraints: request.constraints ?? '',
    outputFormat: request.output_format,
    strategyMode: request.strategy_mode,
    selectedStrategies: request.selected_strategies,
    versions: [version],
  };

  const next = [newEntry, ...existing].slice(0, MAX_HISTORY_ITEMS);
  return { items: next, entryId: newEntry.id, saved: saveHistory(next) };
}

export function renameHistoryItem(items: HistoryItem[], id: string, title: string): HistoryItem[] {
  const clean = title.trim();
  if (!clean) return items;
  const next = items.map((item) =>
    item.id === id ? { ...item, title: clean.slice(0, 80), updatedAt: new Date().toISOString() } : item,
  );
  saveHistory(next);
  return next;
}

export function duplicateHistoryItem(items: HistoryItem[], id: string): HistoryItem[] {
  const source = items.find((item) => item.id === id);
  if (!source) return items;
  const now = new Date().toISOString();
  const copy: HistoryItem = {
    ...source,
    id: generateId(),
    title: `${source.title} (Copy)`.slice(0, 80),
    createdAt: now,
    updatedAt: now,
    versions: source.versions.map((v) => ({ ...v, id: generateId() })),
  };
  const next = [copy, ...items].slice(0, MAX_HISTORY_ITEMS);
  saveHistory(next);
  return next;
}

export function deleteHistoryItem(items: HistoryItem[], id: string): HistoryItem[] {
  const next = items.filter((item) => item.id !== id);
  saveHistory(next);
  return next;
}

export function filterHistory(
  items: HistoryItem[],
  query: string,
  category: string,
): HistoryItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.role.toLowerCase().includes(q)
    );
  });
}
