import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import HeroVisual from './HeroVisual';

export default function Hero() {
  const navigate = useNavigate();

  return (
    <section className="pt-32 pb-20 md:pt-44 md:pb-36 px-6 md:px-12">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-surface-container-low border border-black/5 rounded-full mb-6">
              <span className="w-2 h-2 rounded-full bg-primary hero-pulse" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant">
                Intelligent Meta-Prompt Optimization System
              </span>
            </div>

            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-on-surface mb-8 leading-[1.08]">
              From Raw Intent to <span className="text-primary italic">Engineered</span> Prompts.
            </h1>

            <p className="text-lg md:text-xl text-on-surface-variant max-w-2xl mb-10 leading-relaxed">
              LLM MetaForge is a precision prompt engineering studio for developers, researchers, analysts, and students to classify intent, select strategies, evaluate quality, and refine prompts reliably.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                type="button"
                onClick={() => navigate('/optimize')}
                className="bg-primary hover:bg-primary-dim text-white px-8 py-4 rounded-lg font-semibold text-base shadow-lg shadow-primary/15 transition-all active:scale-[0.99]"
              >
                Open Optimizer
              </button>
              <a
                href="#how-it-works"
                className="px-8 py-4 rounded-lg font-semibold text-base border border-black/10 bg-white hover:bg-surface-container-low text-on-surface text-center transition-colors"
              >
                Explore Pipeline
              </a>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.15 }}
            className="lg:col-span-5"
          >
            <HeroVisual />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
