import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  History,
  Pencil,
  Search,
  Trash2,
  X,
  FolderOpen,
  Check,
  ShieldCheck,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  type HistoryItem,
  type PromptVersion,
  type TaskCategory,
} from '@/types/prompt';
import { filterHistory } from '@/lib/storage';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: HistoryItem[];
  activeItemId: string | null;
  onLoad: (item: HistoryItem, version?: PromptVersion) => void;
  onRename: (id: string, title: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function HistoryDrawer({
  isOpen,
  onClose,
  items,
  activeItemId,
  onLoad,
  onRename,
  onDuplicate,
  onDelete,
}: HistoryDrawerProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [pendingDelete, setPendingDelete] = useState<HistoryItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const confirmDialog = confirmDialogRef.current;
    if (!confirmDialog) return;
    if (pendingDelete) {
      if (!confirmDialog.open) confirmDialog.showModal();
    } else if (confirmDialog.open) {
      confirmDialog.close();
    }
  }, [pendingDelete]);

  const filtered = filterHistory(items, query, categoryFilter);

  const startRename = (item: HistoryItem) => {
    setEditingId(item.id);
    setEditingTitle(item.title);
  };

  const commitRename = (id: string) => {
    if (editingTitle.trim()) {
      onRename(id, editingTitle.trim());
    }
    setEditingId(null);
    setEditingTitle('');
  };

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby="history-dialog-title"
        onClose={onClose}
        className="w-full max-w-2xl rounded-xl border border-black/10 bg-surface p-0 text-on-surface shadow-2xl m-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/5 bg-white rounded-t-xl">
          <div className="flex items-center gap-2.5">
            <History size={18} className="text-primary" aria-hidden="true" />
            <h1 id="history-dialog-title" className="text-lg font-bold font-headline">
              Prompt History
            </h1>
            <span className="text-xs font-mono text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded">
              {items.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prompt history"
            className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Privacy note */}
          <div className="flex items-start gap-2 px-3 py-2 rounded-lg bg-surface-container-low border border-black/5 text-xs text-on-surface-variant">
            <ShieldCheck size={14} className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Saved locally in your browser (<code className="font-mono">localStorage</code>). Prompts are never persisted on our server.
            </span>
          </div>

          {/* Search & filter */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 relative">
              <label htmlFor="history-search" className="visually-hidden">
                Search prompt history
              </label>
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/60 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="history-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, task, or role..."
                autoFocus
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-black/10 text-sm text-on-surface"
              />
            </div>

            <div>
              <label htmlFor="history-category-filter" className="visually-hidden">
                Filter by category
              </label>
              <select
                id="history-category-filter"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-black/10 text-sm text-on-surface"
              >
                <option value="all">All Categories</option>
                {(Object.keys(CATEGORY_LABELS) as TaskCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* List */}
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-on-surface-variant border border-dashed border-black/10 rounded-lg bg-white">
              {items.length === 0
                ? 'No saved prompts yet. Generate an optimized prompt to store it here.'
                : 'No saved prompts match your current search or filter.'}
            </div>
          ) : (
            <ul className="space-y-3">
              {filtered.map((item) => {
                const isActive = item.id === activeItemId;
                const latest = item.versions[0];
                return (
                  <li
                    key={item.id}
                    className={`rounded-lg border p-4 bg-white transition-colors ${
                      isActive ? 'border-primary/40 ring-1 ring-primary/15' : 'border-black/5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        {editingId === item.id ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              commitRename(item.id);
                            }}
                            className="flex items-center gap-2"
                          >
                            <label htmlFor={`rename-${item.id}`} className="visually-hidden">
                              Rename prompt
                            </label>
                            <input
                              id={`rename-${item.id}`}
                              type="text"
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              maxLength={80}
                              autoFocus
                              className="flex-1 px-2.5 py-1 rounded border border-primary/40 text-sm"
                            />
                            <button
                              type="submit"
                              aria-label="Save title"
                              className="p-1.5 rounded bg-primary text-white hover:bg-primary-dim"
                            >
                              <Check size={14} aria-hidden="true" />
                            </button>
                          </form>
                        ) : (
                          <div className="font-semibold text-sm text-on-surface truncate">
                            {item.title}
                          </div>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-on-surface-variant">
                          <span className="px-2 py-0.5 rounded bg-surface-container-low font-medium">
                            {CATEGORY_LABELS[item.category] ?? item.category}
                          </span>
                          <span>Role: {item.role}</span>
                          <span>·</span>
                          <span>{item.versions.length} version{item.versions.length === 1 ? '' : 's'}</span>
                          {latest?.evaluation?.status === 'evaluated' &&
                            latest.evaluation.optimized_score !== null && (
                              <>
                                <span>·</span>
                                <span className="text-primary font-mono">
                                  Est. {latest.evaluation.optimized_score}/100
                                </span>
                              </>
                            )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onLoad(item, latest);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-primary text-white hover:bg-primary-dim transition-colors"
                        >
                          <FolderOpen size={13} aria-hidden="true" />
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => startRename(item)}
                          aria-label={`Rename ${item.title}`}
                          className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                        >
                          <Pencil size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(item.id)}
                          aria-label={`Duplicate ${item.title}`}
                          className="p-1.5 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low"
                        >
                          <Copy size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(item)}
                          aria-label={`Delete ${item.title}`}
                          className="p-1.5 rounded text-on-surface-variant hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {item.versions.length > 1 && (
                      <div className="mt-3 pt-2.5 border-t border-black/5">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mb-1.5">
                          Previous Versions
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {item.versions.map((ver, vIdx) => (
                            <button
                              key={ver.id}
                              type="button"
                              onClick={() => {
                                onLoad(item, ver);
                                onClose();
                              }}
                              className="px-2 py-1 rounded text-[11px] bg-surface-container-low hover:bg-surface-container-high border border-black/5 text-on-surface font-mono transition-colors"
                            >
                              v{item.versions.length - vIdx}
                              {ver.evaluation.status === 'evaluated' &&
                              ver.evaluation.optimized_score !== null
                                ? ` · ${ver.evaluation.optimized_score}`
                                : ''}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </dialog>

      {/* Native confirmation modal for delete */}
      <dialog
        ref={confirmDialogRef}
        aria-labelledby="confirm-delete-title"
        onClose={() => setPendingDelete(null)}
        className="w-full max-w-md rounded-xl border border-black/10 bg-white p-6 text-on-surface shadow-2xl m-auto"
      >
        <h1 id="confirm-delete-title" className="text-base font-bold font-headline">
          Delete saved prompt?
        </h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          This permanently removes <strong className="text-on-surface">{pendingDelete?.title}</strong> and all of its saved versions from browser history.
        </p>
        <form method="dialog" className="mt-6 flex justify-end gap-2">
          <button
            type="submit"
            value="cancel"
            autoFocus
            onClick={() => setPendingDelete(null)}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-surface-container-low hover:bg-surface-container-high text-on-surface transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            value="delete"
            onClick={() => {
              if (pendingDelete) onDelete(pendingDelete.id);
              setPendingDelete(null);
            }}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-red-700 hover:bg-red-800 text-white transition-colors"
          >
            Delete
          </button>
        </form>
      </dialog>
    </>
  );
}
