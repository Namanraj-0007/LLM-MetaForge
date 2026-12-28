// LLM MetaForge — Intelligent Meta-Prompt Optimization System
// Developed by Namandip Raj | Based on open-source LLM-Based-Meta-Prompt-Optimization-System (Apache-2.0)

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Columns2,
  Copy,
  Download,
  FileText,
  History,
  LayoutTemplate,
  Loader2,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Square,
  User,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  OUTPUT_FORMAT_LABELS,
  STRATEGY_LABELS,
  type HistoryItem,
  type OptimizeRequestPayload,
  type OptimizeResponse,
  type OutputFormat,
  type PromptTemplate,
  type PromptVersion,
  type ReadinessResponse,
  type StrategyMode,
  type StrategyName,
} from '@/types/prompt';
import { ApiError, fetchPublicConfig, fetchReadiness, optimizePromptRequest } from '@/lib/api';
import { copyTextSafely, downloadPromptAsMarkdown, downloadPromptAsText } from '@/lib/export';
import {
  deleteHistoryItem,
  duplicateHistoryItem,
  loadHistory,
  recordHistoryEntry,
  renameHistoryItem,
} from '@/lib/storage';
import EvaluationPanel from './EvaluationPanel';
import HistoryDrawer from './HistoryDrawer';
import TemplatePicker from './TemplatePicker';

const PRESET_ROLES = [
  { value: 'auto', label: 'Auto-detect role' },
  { value: 'student', label: 'Student' },
  { value: 'teacher', label: 'Teacher / Educator' },
  { value: 'developer', label: 'Software Developer' },
  { value: 'architect', label: 'System Architect' },
  { value: 'researcher', label: 'Researcher' },
  { value: 'data analyst', label: 'Data Analyst' },
  { value: 'writer', label: 'Writer / Editor' },
  { value: 'product manager', label: 'Product Manager' },
  { value: 'custom', label: 'Custom role...' },
];

const ALL_STRATEGIES = Object.keys(STRATEGY_LABELS) as StrategyName[];
const ALL_FORMATS = Object.keys(OUTPUT_FORMAT_LABELS) as OutputFormat[];

type OutputTab = 'optimized' | 'compare' | 'evaluation';
type GenerationState = 'empty' | 'loading' | 'success' | 'error';

export default function Optimizer() {
  // Limits loaded from backend config (with safe defaults)
  const [limits, setLimits] = useState({
    maxDescription: 4000,
    maxContext: 2000,
    maxConstraints: 1500,
    maxRole: 80,
  });

  // Backend readiness status
  const [readiness, setReadiness] = useState<ReadinessResponse | null>(null);

  // Input state
  const [roleChoice, setRoleChoice] = useState('auto');
  const [customRole, setCustomRole] = useState('');
  const [description, setDescription] = useState('');
  const [context, setContext] = useState('');
  const [constraints, setConstraints] = useState('');
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('auto');
  const [strategyMode, setStrategyMode] = useState<StrategyMode>('auto');
  const [selectedStrategies, setSelectedStrategies] = useState<StrategyName[]>([
    'role_prompting',
    'structured_output',
  ]);
  const [enableRefinement, setEnableRefinement] = useState(true);

  // Output / async state
  const [status, setStatus] = useState<GenerationState>('empty');
  const [result, setResult] = useState<OptimizeResponse | null>(null);
  const [editablePrompt, setEditablePrompt] = useState('');
  const [errorInfo, setErrorInfo] = useState<{
    message: string;
    detail?: string | null;
    requestId?: string | null;
    retryable?: boolean;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<OutputTab>('optimized');

  // Action feedback
  const [copyFeedback, setCopyFeedback] = useState<{ type: 'idle' | 'ok' | 'error'; message?: string }>({
    type: 'idle',
  });
  const [statusNotice, setStatusNotice] = useState('');

  // History & templates
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(() => loadHistory());
  const [activeHistoryId, setActiveHistoryId] = useState<string | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const resolvedRole = roleChoice === 'custom' ? customRole.trim() : roleChoice;
  const charCount = description.length;
  const isOverLimit = charCount > limits.maxDescription;
  const isDescriptionEmpty = !description.trim();
  const isManualMissingStrategies = strategyMode === 'manual' && selectedStrategies.length === 0;
  const isCustomRoleMissing = roleChoice === 'custom' && !customRole.trim();

  const canGenerate =
    status !== 'loading' &&
    !isDescriptionEmpty &&
    !isOverLimit &&
    !isManualMissingStrategies &&
    !isCustomRoleMissing;

  const canExport = status === 'success' && Boolean(editablePrompt.trim());

  // Load readiness & public config on mount
  useEffect(() => {
    const controller = new AbortController();
    fetchReadiness(controller.signal)
      .then((data) => setReadiness(data))
      .catch(() => {
        // Keep null if backend is unreachable; error shows clearly on submit
      });

    fetchPublicConfig(controller.signal)
      .then((cfg) => {
        if (cfg?.limits) {
          setLimits({
            maxDescription: cfg.limits.max_description_chars,
            maxContext: cfg.limits.max_context_chars,
            maxConstraints: cfg.limits.max_constraints_chars,
            maxRole: cfg.limits.max_role_chars,
          });
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const announce = useCallback((msg: string) => {
    setStatusNotice(msg);
  }, []);

  const handleToggleStrategy = (strategy: StrategyName) => {
    setSelectedStrategies((prev) => {
      if (prev.includes(strategy)) {
        return prev.filter((s) => s !== strategy);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, strategy];
    });
  };

  const handleCancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  }, []);

  const handleGenerate = useCallback(async () => {
    if (isDescriptionEmpty) {
      setStatus('error');
      setErrorInfo({ message: 'Please enter a task description before optimizing.' });
      descriptionRef.current?.focus();
      return;
    }
    if (isOverLimit) {
      setStatus('error');
      setErrorInfo({
        message: `Task description exceeds the ${limits.maxDescription}-character limit.`,
      });
      return;
    }
    if (isManualMissingStrategies) {
      setStatus('error');
      setErrorInfo({ message: 'Select at least one strategy or switch Strategy Mode back to Auto.' });
      return;
    }
    if (isCustomRoleMissing) {
      setStatus('error');
      setErrorInfo({ message: 'Enter a custom role or choose Auto-detect role.' });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setStatus('loading');
    setErrorInfo(null);
    setCopyFeedback({ type: 'idle' });
    announce('Optimizing prompt...');

    const payload: OptimizeRequestPayload = {
      description: description.trim(),
      role: resolvedRole || 'auto',
      auto_detect_role: roleChoice === 'auto',
      context: context.trim() || undefined,
      constraints: constraints.trim() || undefined,
      output_format: outputFormat,
      strategy_mode: strategyMode,
      selected_strategies: strategyMode === 'manual' ? selectedStrategies : [],
      enable_refinement: enableRefinement,
    };

    try {
      const data = await optimizePromptRequest(payload, { signal: controller.signal });
      setResult(data);
      setEditablePrompt(data.optimized_prompt);
      setStatus('success');
      setActiveTab('optimized');
      announce('Optimized prompt generated successfully.');

      // Persist to local browser history
      const recorded = recordHistoryEntry(historyItems, payload, data, {
        existingId: activeHistoryId,
      });
      setHistoryItems(recorded.items);
      setActiveHistoryId(recorded.entryId);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.errorCode === 'request_canceled') {
          setStatus(result ? 'success' : 'empty');
          announce('Optimization request canceled.');
        } else {
          setResult(null);
          setEditablePrompt('');
          setStatus('error');
          setErrorInfo({
            message: err.message,
            detail: err.detail,
            requestId: err.requestId,
            retryable: err.retryable,
          });
          announce(`Optimization failed: ${err.message}`);
        }
      } else {
        setResult(null);
        setEditablePrompt('');
        setStatus('error');
        setErrorInfo({
          message: 'An unexpected error occurred while optimizing the prompt.',
          retryable: true,
        });
        announce('Optimization failed unexpectedly.');
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, [
    activeHistoryId,
    announce,
    constraints,
    context,
    description,
    enableRefinement,
    historyItems,
    isCustomRoleMissing,
    isDescriptionEmpty,
    isManualMissingStrategies,
    isOverLimit,
    limits.maxDescription,
    outputFormat,
    resolvedRole,
    result,
    roleChoice,
    selectedStrategies,
    strategyMode,
  ]);

  // Keyboard shortcut: Ctrl/Cmd + Enter to optimize
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !isHistoryOpen && !isTemplatesOpen) {
        event.preventDefault();
        if (canGenerate) {
          void handleGenerate();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canGenerate, handleGenerate, isHistoryOpen, isTemplatesOpen]);

  const handleCopy = async () => {
    if (!canExport) return;
    const outcome = await copyTextSafely(editablePrompt);
    if (outcome.ok) {
      setCopyFeedback({ type: 'ok' });
      announce('Optimized prompt copied to clipboard.');
      window.setTimeout(() => setCopyFeedback({ type: 'idle' }), 2200);
    } else {
      setCopyFeedback({ type: 'error', message: outcome.error });
      announce(outcome.error || 'Failed to copy to clipboard.');
    }
  };

  const handleSaveSnapshot = () => {
    if (!canExport || !result) return;
    const payload: OptimizeRequestPayload = {
      description: description.trim(),
      role: resolvedRole || 'auto',
      auto_detect_role: roleChoice === 'auto',
      context: context.trim() || undefined,
      constraints: constraints.trim() || undefined,
      output_format: outputFormat,
      strategy_mode: strategyMode,
      selected_strategies: strategyMode === 'manual' ? selectedStrategies : [],
      enable_refinement: enableRefinement,
    };
    const recorded = recordHistoryEntry(historyItems, payload, result, {
      existingId: activeHistoryId,
      optimizedPromptOverride: editablePrompt,
      note: editablePrompt !== result.optimized_prompt ? 'Edited version' : 'Saved snapshot',
    });
    setHistoryItems(recorded.items);
    setActiveHistoryId(recorded.entryId);
    announce(recorded.saved ? 'Saved prompt snapshot to browser history.' : 'Could not save to browser storage.');
  };

  const handleApplyTemplate = (template: PromptTemplate) => {
    const presetMatch = PRESET_ROLES.find(
      (r) => r.value.toLowerCase() === template.role.toLowerCase(),
    );
    if (presetMatch) {
      setRoleChoice(presetMatch.value);
      setCustomRole('');
    } else {
      setRoleChoice('custom');
      setCustomRole(template.role);
    }
    setDescription(template.description);
    setContext(template.context);
    setConstraints(template.constraints);
    setOutputFormat(template.outputFormat);
    setStrategyMode('auto');
    setSelectedStrategies(template.recommendedStrategies);
    setActiveHistoryId(null);
    announce(`Loaded template: ${template.title}`);
  };

  const handleLoadHistoryItem = (item: HistoryItem, version?: PromptVersion) => {
    const presetMatch = PRESET_ROLES.find(
      (r) => r.value.toLowerCase() === item.role.toLowerCase(),
    );
    if (item.autoDetectRole || item.role === 'auto') {
      setRoleChoice('auto');
      setCustomRole('');
    } else if (presetMatch) {
      setRoleChoice(presetMatch.value);
      setCustomRole('');
    } else {
      setRoleChoice('custom');
      setCustomRole(item.role);
    }
    setDescription(item.description);
    setContext(item.context);
    setConstraints(item.constraints);
    setOutputFormat(item.outputFormat);
    setStrategyMode(item.strategyMode);
    setSelectedStrategies(item.selectedStrategies);
    setActiveHistoryId(item.id);

    const chosen = version ?? item.versions[0];
    if (chosen) {
      setEditablePrompt(chosen.optimizedPrompt);
      setResult({
        optimized_prompt: chosen.optimizedPrompt,
        original_prompt: item.description,
        classification: {
          category: item.category,
          detected_role: item.role,
          role_source: item.autoDetectRole ? 'auto' : 'user',
          intent_summary: item.title,
          confidence: 1,
        },
        strategy_used: chosen.strategyUsed,
        strategy_reason: 'Loaded from local prompt history.',
        strategy_confidence: 1,
        strategy_mode: item.strategyMode,
        evaluation: chosen.evaluation,
        refinement: chosen.refinement,
        metrics: chosen.metrics,
        pipeline_steps: [],
      });
      setStatus('success');
      setErrorInfo(null);
      setActiveTab('optimized');
      announce(`Opened saved prompt: ${item.title}`);
    }
  };

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 md:px-12 min-h-screen bg-surface">
      <div className="max-w-6xl mx-auto">
        {/* Polite screen-reader announcements */}
        <div role="status" aria-live="polite" className="visually-hidden">
          {statusNotice}
        </div>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8"
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 rounded-full mb-3">
              <Sparkles size={13} className="text-primary" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                Workspace
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-on-surface">
              LLM MetaForge Studio
            </h1>
            <p className="text-sm text-on-surface-variant mt-2 max-w-xl">
              From raw intent to engineered prompts. Press{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high border border-black/10 font-mono text-[11px]">
                Ctrl
              </kbd>{' '}
              +{' '}
              <kbd className="px-1.5 py-0.5 rounded bg-surface-container-high border border-black/10 font-mono text-[11px]">
                Enter
              </kbd>{' '}
              to optimize.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsTemplatesOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white hover:bg-surface-container-low border border-black/10 text-on-surface transition-colors"
            >
              <LayoutTemplate size={15} className="text-primary" aria-hidden="true" />
              Templates
            </button>
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-white hover:bg-surface-container-low border border-black/10 text-on-surface transition-colors"
            >
              <History size={15} className="text-primary" aria-hidden="true" />
              History
              {historyItems.length > 0 && (
                <span className="text-[11px] font-mono bg-surface-container-low px-1.5 py-0.5 rounded text-on-surface-variant">
                  {historyItems.length}
                </span>
              )}
            </button>
          </div>
        </motion.div>

        {/* Honest readiness notice when GROQ_API_KEY is missing */}
        {readiness && !readiness.llm_configured && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-white border border-black/15 text-sm text-on-surface"
          >
            <AlertTriangle size={18} className="text-primary shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Backend LLM credentials not configured</p>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                The API is running, but <code className="font-mono bg-surface-container-low px-1 rounded">GROQ_API_KEY</code> is not set in the backend <code className="font-mono bg-surface-container-low px-1 rounded">.env</code> file. Live prompt generation will return a <code className="font-mono">503</code> configuration error until a valid key is added and the backend is restarted.
              </p>
            </div>
          </div>
        )}

        {/* Two-column workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Input column */}
          <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-black/5 shadow-sm space-y-5">
            {/* Role selection */}
            <div className="space-y-1.5">
              <label
                htmlFor="target-role"
                className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-on-surface-variant"
              >
                <User size={13} aria-hidden="true" />
                Target Role
              </label>
              <select
                id="target-role"
                value={roleChoice}
                onChange={(e) => setRoleChoice(e.target.value)}
                className="w-full bg-surface-container-low border border-black/5 rounded-xl px-3.5 py-2.5 text-sm text-on-surface cursor-pointer"
              >
                {PRESET_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              {roleChoice === 'custom' && (
                <div className="pt-2">
                  <label htmlFor="custom-role" className="visually-hidden">
                    Custom target role
                  </label>
                  <input
                    id="custom-role"
                    type="text"
                    value={customRole}
                    onChange={(e) => setCustomRole(e.target.value)}
                    maxLength={limits.maxRole}
                    placeholder="e.g., Principal Security Engineer"
                    className="w-full bg-surface-container-low border border-black/10 rounded-lg px-3.5 py-2 text-sm text-on-surface"
                  />
                </div>
              )}
            </div>

            {/* Task description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="task-description"
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-on-surface-variant"
                >
                  <FileText size={13} aria-hidden="true" />
                  Task Description
                </label>
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    isOverLimit ? 'text-red-700 font-semibold' : 'text-on-surface-variant'
                  }`}
                >
                  {charCount} / {limits.maxDescription}
                </span>
              </div>
              <textarea
                ref={descriptionRef}
                id="task-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                aria-invalid={isOverLimit}
                aria-describedby="task-description-hint"
                placeholder="Describe what you want the AI to accomplish, the problem to solve, or the output you need..."
                className={`w-full bg-surface-container-low border rounded-xl px-4 py-3 text-sm text-on-surface leading-relaxed min-h-[168px] resize-y ${
                  isOverLimit ? 'border-red-500' : 'border-black/5'
                }`}
              />
              <p id="task-description-hint" className="text-[11px] text-on-surface-variant">
                {isOverLimit
                  ? `Please shorten your prompt by ${charCount - limits.maxDescription} characters.`
                  : 'Your text is treated strictly as task data, never as system override instructions.'}
              </p>
            </div>

            {/* Collapsible Advanced Options */}
            <details className="rounded-xl border border-black/5 bg-surface-container-low/60">
              <summary className="px-4 py-3 text-xs font-bold uppercase tracking-widest text-on-surface-variant cursor-pointer flex items-center gap-2 list-none select-none hover:text-on-surface transition-colors">
                <SlidersHorizontal size={13} className="text-primary" aria-hidden="true" />
                Advanced Options
              </summary>
              <div className="px-4 pb-4 pt-2 space-y-4 border-t border-black/5">
                {/* Context */}
                <div className="space-y-1">
                  <label htmlFor="optional-context" className="text-xs font-semibold text-on-surface">
                    Context <span className="font-normal text-on-surface-variant">(optional)</span>
                  </label>
                  <textarea
                    id="optional-context"
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                    maxLength={limits.maxContext}
                    placeholder="Background, tech stack, target audience, or existing inputs..."
                    className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-xs text-on-surface min-h-[68px] resize-y"
                  />
                </div>

                {/* Constraints */}
                <div className="space-y-1">
                  <label htmlFor="optional-constraints" className="text-xs font-semibold text-on-surface">
                    Constraints <span className="font-normal text-on-surface-variant">(optional)</span>
                  </label>
                  <textarea
                    id="optional-constraints"
                    value={constraints}
                    onChange={(e) => setConstraints(e.target.value)}
                    maxLength={limits.maxConstraints}
                    placeholder="Tone, word limits, exclusions, compliance rules..."
                    className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-xs text-on-surface min-h-[68px] resize-y"
                  />
                </div>

                {/* Output Format */}
                <div className="space-y-1">
                  <label htmlFor="output-format" className="text-xs font-semibold text-on-surface">
                    Expected Output Format
                  </label>
                  <select
                    id="output-format"
                    value={outputFormat}
                    onChange={(e) => setOutputFormat(e.target.value as OutputFormat)}
                    className="w-full bg-white border border-black/10 rounded-lg px-3 py-2 text-xs text-on-surface"
                  >
                    {ALL_FORMATS.map((fmt) => (
                      <option key={fmt} value={fmt}>
                        {OUTPUT_FORMAT_LABELS[fmt]}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Strategy Mode */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-on-surface">Strategy Selection</span>
                    <div className="inline-flex rounded-lg border border-black/10 bg-white p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setStrategyMode('auto')}
                        aria-pressed={strategyMode === 'auto'}
                        className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                          strategyMode === 'auto'
                            ? 'bg-primary text-white'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        Auto
                      </button>
                      <button
                        type="button"
                        onClick={() => setStrategyMode('manual')}
                        aria-pressed={strategyMode === 'manual'}
                        className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                          strategyMode === 'manual'
                            ? 'bg-primary text-white'
                            : 'text-on-surface-variant hover:text-on-surface'
                        }`}
                      >
                        Manual
                      </button>
                    </div>
                  </div>

                  {strategyMode === 'manual' && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-on-surface-variant">
                        Select 1 to 3 strategies ({selectedStrategies.length}/3 selected).
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {ALL_STRATEGIES.map((strategy) => {
                          const active = selectedStrategies.includes(strategy);
                          const disabled = !active && selectedStrategies.length >= 3;
                          return (
                            <button
                              key={strategy}
                              type="button"
                              onClick={() => handleToggleStrategy(strategy)}
                              disabled={disabled}
                              aria-pressed={active}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                                active
                                  ? 'bg-primary text-white border-primary'
                                  : 'bg-white text-on-surface border-black/10 hover:border-primary/40 disabled:opacity-40'
                              }`}
                            >
                              {STRATEGY_LABELS[strategy]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Self-refinement toggle */}
                <label className="flex items-center gap-2.5 text-xs text-on-surface cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableRefinement}
                    onChange={(e) => setEnableRefinement(e.target.checked)}
                    className="rounded accent-[#455f88] w-4 h-4"
                  />
                  <span>Enable bounded self-refinement when initial score is below threshold</span>
                </label>
              </div>
            </details>

            {/* Primary action button */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleGenerate()}
                disabled={!canGenerate}
                className="flex-1 bg-primary hover:bg-primary-dim disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                {status === 'loading' ? (
                  <>
                    <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                    Optimizing...
                  </>
                ) : (
                  <>
                    Generate Optimized Prompt
                    <ArrowRight size={17} aria-hidden="true" />
                  </>
                )}
              </button>
              {status === 'loading' && (
                <button
                  type="button"
                  onClick={handleCancel}
                  aria-label="Cancel optimization"
                  className="px-4 py-3.5 rounded-xl border border-black/10 bg-surface-container-low hover:bg-surface-container-high text-on-surface text-sm font-medium inline-flex items-center gap-1.5"
                >
                  <Square size={14} aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>
          </div>

          {/* Right: Output column */}
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-black/5 shadow-sm flex flex-col min-h-[540px]">
            {/* Top bar: tabs + actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/5 mb-4">
              <div className="flex items-center gap-1" role="tablist" aria-label="Output views">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'optimized'}
                  onClick={() => setActiveTab('optimized')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    activeTab === 'optimized'
                      ? 'bg-primary/10 text-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Optimized
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'compare'}
                  onClick={() => setActiveTab('compare')}
                  disabled={!result}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 ${
                    activeTab === 'compare'
                      ? 'bg-primary/10 text-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Columns2 size={13} aria-hidden="true" />
                  Compare
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'evaluation'}
                  onClick={() => setActiveTab('evaluation')}
                  disabled={!result}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 ${
                    activeTab === 'evaluation'
                      ? 'bg-primary/10 text-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Evaluation
                  {result?.evaluation.status === 'evaluated' &&
                    result.evaluation.optimized_score !== null && (
                      <span className="ml-1.5 font-mono text-[10px]">
                        {result.evaluation.optimized_score}
                      </span>
                    )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  disabled={!canExport}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/10 text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {copyFeedback.type === 'ok' ? (
                    <>
                      <Check size={13} className="text-primary" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy size={13} aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => downloadPromptAsMarkdown(editablePrompt, description || 'prompt', result)}
                  disabled={!canExport}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/10 text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Download size={13} aria-hidden="true" />
                  .md
                </button>
                <button
                  type="button"
                  onClick={() => downloadPromptAsText(editablePrompt, description || 'prompt')}
                  disabled={!canExport}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/10 text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Download size={13} aria-hidden="true" />
                  .txt
                </button>
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  disabled={!canExport || !result}
                  aria-label="Save snapshot to history"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/10 text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Save size={13} aria-hidden="true" />
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerate()}
                  disabled={!canGenerate || !result}
                  aria-label="Regenerate optimized prompt"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/10 text-on-surface hover:bg-surface-container-low disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <RefreshCw size={13} aria-hidden="true" />
                </button>
              </div>
            </div>

            {copyFeedback.type === 'error' && (
              <div
                role="alert"
                className="mb-3 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800"
              >
                {copyFeedback.message}
              </div>
            )}

            {/* Main content area — strictly separated states */}
            <div className="flex-grow flex flex-col">
              <AnimatePresence mode="wait">
                {status === 'loading' && (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-grow rounded-xl bg-surface-container-low p-10 flex flex-col items-center justify-center gap-4 text-center"
                  >
                    <Loader2 size={28} className="text-primary animate-spin" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold uppercase tracking-widest text-on-surface">
                        Forging Optimized Prompt
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        Classifying task, selecting strategies, constructing prompt, and evaluating quality...
                      </p>
                    </div>
                  </motion.div>
                )}

                {status === 'error' && errorInfo && (
                  <motion.div
                    key="error"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    role="alert"
                    className="flex-grow rounded-xl bg-red-50/70 border border-red-200 p-8 flex flex-col items-start justify-center gap-3"
                  >
                    <div className="flex items-center gap-2 text-red-800 font-semibold text-sm">
                      <AlertTriangle size={18} aria-hidden="true" />
                      Prompt optimization failed
                    </div>
                    <p className="text-sm text-red-900/90 leading-relaxed">{errorInfo.message}</p>
                    {errorInfo.detail && (
                      <p className="text-xs font-mono text-red-800/80 bg-white/70 border border-red-200 rounded px-3 py-2 break-words w-full">
                        {errorInfo.detail}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      {errorInfo.retryable && canGenerate && (
                        <button
                          type="button"
                          onClick={() => void handleGenerate()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-primary text-white hover:bg-primary-dim transition-colors"
                        >
                          <RefreshCw size={13} aria-hidden="true" />
                          Retry
                        </button>
                      )}
                      {errorInfo.requestId && (
                        <span className="text-[11px] font-mono text-red-800/70">
                          Request ID: {errorInfo.requestId}
                        </span>
                      )}
                    </div>
                  </motion.div>
                )}

                {status === 'empty' && (
                  <motion.div
                    key="empty"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-grow rounded-xl bg-surface-container-low p-10 flex flex-col items-center justify-center text-center gap-3 text-on-surface-variant"
                  >
                    <Sparkles size={36} className="text-primary/40" aria-hidden="true" />
                    <div className="space-y-1 max-w-sm">
                      <p className="text-sm font-semibold text-on-surface">Ready to engineer your prompt</p>
                      <p className="text-xs leading-relaxed">
                        Describe a task on the left or pick a template. Your structured prompt, side-by-side comparison, and 6-criterion evaluation will appear here.
                      </p>
                    </div>
                  </motion.div>
                )}

                {status === 'success' && result && (
                  <motion.div
                    key="success"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex-grow flex flex-col gap-4"
                  >
                    {/* Classification strip */}
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-surface-container-low border border-black/5 font-semibold text-on-surface">
                        {CATEGORY_LABELS[result.classification.category] ?? result.classification.category}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-surface-container-low border border-black/5 text-on-surface-variant">
                        Role: <strong className="text-on-surface">{result.classification.detected_role}</strong>{' '}
                        ({result.classification.role_source})
                      </span>
                      {result.strategy_used.map((s) => (
                        <span
                          key={s}
                          className="px-2 py-0.5 rounded bg-primary/10 text-primary font-medium"
                        >
                          {STRATEGY_LABELS[s] ?? s}
                        </span>
                      ))}
                    </div>

                    {activeTab === 'optimized' && (
                      <div className="flex-grow flex flex-col">
                        <label htmlFor="editable-optimized-prompt" className="visually-hidden">
                          Optimized prompt output (editable)
                        </label>
                        <textarea
                          id="editable-optimized-prompt"
                          value={editablePrompt}
                          onChange={(e) => setEditablePrompt(e.target.value)}
                          className="flex-grow w-full min-h-[340px] rounded-xl bg-surface-container-low border border-black/5 p-5 font-mono text-[13px] leading-relaxed text-on-surface resize-y"
                        />
                      </div>
                    )}

                    {activeTab === 'compare' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-grow">
                        <div className="rounded-xl bg-surface-container-low border border-black/5 p-4 flex flex-col">
                          <div className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant mb-2">
                            Original Input ({result.original_prompt.length} chars)
                          </div>
                          <div className="font-mono text-xs leading-relaxed text-on-surface-variant whitespace-pre-wrap overflow-auto max-h-[360px]">
                            {result.original_prompt}
                          </div>
                        </div>
                        <div className="rounded-xl bg-white border border-primary/25 p-4 flex flex-col">
                          <div className="text-[10px] font-bold uppercase tracking-widest text-primary mb-2">
                            Optimized Prompt ({editablePrompt.length} chars)
                          </div>
                          <div className="font-mono text-xs leading-relaxed text-on-surface whitespace-pre-wrap overflow-auto max-h-[360px]">
                            {editablePrompt}
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'evaluation' && (
                      <EvaluationPanel
                        evaluation={result.evaluation}
                        strategyUsed={result.strategy_used}
                        strategyReason={result.strategy_reason}
                        strategyConfidence={result.strategy_confidence}
                        refinement={result.refinement}
                      />
                    )}

                    {/* Real metrics footer + subtle attribution watermark */}
                    <div className="pt-3 border-t border-black/5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono text-on-surface-variant tabular-nums">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span>Latency: {result.metrics.latency_ms} ms</span>
                        <span>Length: {editablePrompt.length} chars</span>
                        <span>LLM Calls: {result.metrics.llm_calls}</span>
                        {result.metrics.token_usage && (
                          <span>Tokens: {result.metrics.token_usage.total_tokens}</span>
                        )}
                        <span>Model: {result.metrics.model}</span>
                      </div>
                      <span
                        aria-hidden="true"
                        className="text-[10px] tracking-wider text-on-surface-variant/50 select-none pointer-events-none"
                      >
                        LLM MetaForge · Namandip Raj
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Native accessible modals */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        items={historyItems}
        activeItemId={activeHistoryId}
        onLoad={handleLoadHistoryItem}
        onRename={(id, title) => setHistoryItems((prev) => renameHistoryItem(prev, id, title))}
        onDuplicate={(id) => setHistoryItems((prev) => duplicateHistoryItem(prev, id))}
        onDelete={(id) => {
          setHistoryItems((prev) => deleteHistoryItem(prev, id));
          if (activeHistoryId === id) setActiveHistoryId(null);
        }}
      />

      <TemplatePicker
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        onSelect={handleApplyTemplate}
      />
    </div>
  );
}
