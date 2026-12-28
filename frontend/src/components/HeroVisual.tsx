// LLM MetaForge — Intelligent Meta-Prompt Optimization System
// Developed by Namandip Raj | Based on open-source LLM-Based-Meta-Prompt-Optimization-System (Apache-2.0)

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import MetaForgeLogo from './MetaForgeLogo';

export default function HeroVisual() {
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  useEffect(() => {
    if (prefersReducedMotion) {
      setTilt({ rotateX: 0, rotateY: 0 });
    }
  }, [prefersReducedMotion]);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-y * 8).toFixed(2)),
      rotateY: Number((x * 8).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="aspect-square rounded-2xl bg-surface-container-low border border-black/5 flex items-center justify-center p-6 sm:p-10 relative overflow-hidden"
      style={{ perspective: '1000px' }}
    >
      {/* Subtle architectural drafting grid */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 w-full h-full opacity-[0.18]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="draft-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#323232" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#draft-grid)" />
      </svg>

      {/* Layered architectural cards with gentle 3D depth */}
      <motion.div
        animate={{
          rotateX: prefersReducedMotion ? 0 : tilt.rotateX,
          rotateY: prefersReducedMotion ? 0 : tilt.rotateY,
        }}
        transition={{ type: 'spring', stiffness: 180, damping: 22 }}
        style={{ transformStyle: 'preserve-3d' }}
        className="relative w-full max-w-[340px] aspect-[4/4.2]"
      >
        {/* Back layer: Raw draft */}
        <div
          className="absolute inset-x-4 top-0 bottom-10 rounded-xl bg-white/80 border border-black/10 p-4 shadow-sm"
          style={{ transform: prefersReducedMotion ? undefined : 'translateZ(-24px) translate(-10px, -10px)' }}
          aria-hidden="true"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[9px] font-bold uppercase tracking-widest text-on-surface-variant/60">
              01 · Raw Input
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-on-surface-variant/25" />
          </div>
          <div className="space-y-2 opacity-45">
            <div className="h-2 w-4/5 rounded bg-surface-container-high" />
            <div className="h-2 w-3/5 rounded bg-surface-container-high" />
          </div>
        </div>

        {/* Middle layer: Strategy blueprint */}
        <div
          className="absolute inset-x-2 top-6 bottom-5 rounded-xl bg-white border border-black/10 p-5 shadow-md"
          style={{ transform: prefersReducedMotion ? undefined : 'translateZ(0px)' }}
          aria-hidden="true"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-[9px] font-bold uppercase tracking-widest text-primary/70">
              02 · Strategy Blueprint
            </span>
            <span className="text-[9px] font-mono text-on-surface-variant/70">structured</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['Classify', 'Select', 'Evaluate'].map((label) => (
              <div
                key={label}
                className="rounded border border-black/5 bg-surface-container-low px-2 py-2 text-center text-[9px] font-semibold text-on-surface-variant"
              >
                {label}
              </div>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-full rounded bg-surface-container-high overflow-hidden">
              <div className="h-full w-4/5 bg-primary/40 rounded" />
            </div>
            <div className="h-1.5 w-full rounded bg-surface-container-high overflow-hidden">
              <div className="h-full w-11/12 bg-primary/65 rounded" />
            </div>
          </div>
        </div>

        {/* Front layer: Engineered output */}
        <div
          className="relative mt-24 ml-3 mr-0 rounded-xl bg-white border border-primary/25 p-5 shadow-xl"
          style={{ transform: prefersReducedMotion ? undefined : 'translateZ(30px)' }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-primary inline-flex items-center gap-1.5">
              <MetaForgeLogo size={16} variant="flat" />
              03 · MetaForge Output
            </span>
            <span className="text-[10px] font-mono font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">
              Verified
            </span>
          </div>
          <div className="font-mono text-[11px] leading-relaxed text-on-surface space-y-1.5">
            <p>
              <span className="text-primary font-semibold">Role:</span> Senior Engineer
            </p>
            <p>
              <span className="text-primary font-semibold">Format:</span> Markdown + Checks
            </p>
            <p className="text-on-surface-variant">
              6-criterion rubric · bounded refinement
            </p>
          </div>
        </div>
      </motion.div>

      {/* Subtle architectural watermark */}
      <span
        aria-hidden="true"
        className="absolute bottom-3 right-4 text-[9px] font-mono uppercase tracking-[0.2em] text-on-surface-variant/45 select-none pointer-events-none"
      >
        LLM MetaForge · Namandip Raj
      </span>
    </div>
  );
}
