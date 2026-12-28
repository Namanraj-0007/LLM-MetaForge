import { motion } from 'motion/react';
import PipelineVisualizer from './PipelineVisualizer';

const steps = [
  {
    number: '01',
    title: 'Classify & Route',
    description:
      'Analyze task domain, intent, and target role before constructing a single instruction—no generic one-size-fits-all templates.',
  },
  {
    number: '02',
    title: 'Engineer & Protect',
    description:
      'Apply validated prompting strategies while isolating user-supplied content inside clear boundaries against prompt injection.',
  },
  {
    number: '03',
    title: 'Evaluate & Refine',
    description:
      'Score original versus optimized drafts across six criteria, then run a bounded refinement pass only when it measurably helps.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-28 bg-inverse-surface text-white px-6 md:px-12 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/50 mb-5 block">
              Methodology
            </span>
            <h2 className="text-4xl md:text-5xl font-bold mb-14 tracking-tight">How It Works</h2>

            <div className="space-y-12">
              {steps.map((step, index) => (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, x: -16 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.12 }}
                  className="flex gap-6 group"
                >
                  <span className="text-4xl md:text-5xl font-extrabold opacity-20 group-hover:opacity-90 transition-opacity duration-300 font-headline shrink-0">
                    {step.number}
                  </span>
                  <div>
                    <h3 className="text-xl font-bold mb-2 italic">{step.title}</h3>
                    <p className="text-white/65 max-w-sm text-sm leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <PipelineVisualizer />
        </div>
      </div>
    </section>
  );
}
