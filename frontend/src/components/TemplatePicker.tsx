import { useEffect, useRef } from 'react';
import { LayoutTemplate, X, ArrowUpRight } from 'lucide-react';
import { CATEGORY_LABELS, type PromptTemplate } from '@/types/prompt';
import { PROMPT_TEMPLATES } from '@/lib/templates';

interface TemplatePickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (template: PromptTemplate) => void;
}

export default function TemplatePicker({ isOpen, onClose, onSelect }: TemplatePickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="templates-dialog-title"
      onClose={onClose}
      className="w-full max-w-3xl rounded-xl border border-black/10 bg-surface p-0 text-on-surface shadow-2xl m-auto"
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-black/5 bg-white rounded-t-xl">
        <div className="flex items-center gap-2.5">
          <LayoutTemplate size={18} className="text-primary" aria-hidden="true" />
          <h1 id="templates-dialog-title" className="text-lg font-bold font-headline">
            Reusable Prompt Templates
          </h1>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close templates"
          className="p-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low transition-colors"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="p-6 max-h-[75vh] overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PROMPT_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => {
                onSelect(template);
                onClose();
              }}
              className="text-left p-5 rounded-xl bg-white border border-black/5 hover:border-primary/40 hover:bg-surface-container-low/50 transition-all flex flex-col gap-2.5 group"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary">
                  {CATEGORY_LABELS[template.category]}
                </span>
                <ArrowUpRight
                  size={15}
                  className="text-on-surface-variant/50 group-hover:text-primary transition-colors"
                  aria-hidden="true"
                />
              </div>
              <h2 className="text-sm font-bold text-on-surface">{template.title}</h2>
              <p className="text-xs text-on-surface-variant leading-relaxed flex-grow">
                {template.summary}
              </p>
              <div className="text-[11px] font-mono text-on-surface-variant pt-1">
                Role: {template.role}
              </div>
            </button>
          ))}
        </div>
      </div>
    </dialog>
  );
}
