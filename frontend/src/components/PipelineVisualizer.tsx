import { motion } from 'motion/react';
import { Check } from 'lucide-react';

const STAGES = [
  { id: '01', name: 'Classify Intent', meta: 'Domain & Role Detection' },
  { id: '02', name: 'Select Strategy', meta: 'Validated Schema Mapping' },
  { id: '03', name: 'Construct Prompt', meta: 'Untrusted Data Delimiters' },
  { id: '04', name: 'Evaluate Rubric', meta: '6-Criterion Assessment' },
  { id: '05', name: 'Refine Draft', meta: 'Conditional & Bounded' },
  { id: '06', name: 'Re-Evaluate', meta: 'Keep Higher-Scoring Output' },
];

export default function PipelineVisualizer() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/60">
          Optimization Pipeline
        </span>
        <span className="text-[10px] font-mono text-white/40">6 stages · bounded retries</span>
      </div>

      <ol className="space-y-3" aria-label="Prompt optimization pipeline stages">
        {STAGES.map((stage, index) => (
          <motion.li
            key={stage.id}
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.08, duration: 0.35 }}
            className="flex items-center gap-4 p-3.5 rounded-lg border border-white/10 bg-white/[0.02]"
          >
            <span className="text-xs font-mono text-white/40 w-6 shrink-0">{stage.id}</span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-white">{stage.name}</div>
              <div className="text-xs text-white/50">{stage.meta}</div>
            </div>
            <span
              className="w-6 h-6 rounded-full border border-white/15 flex items-center justify-center text-white/70 shrink-0"
              aria-hidden="true"
            >
              <Check size={12} />
            </span>
          </motion.li>
        ))}
      </ol>
    </div>
  );
}
