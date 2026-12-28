// LLM MetaForge — Developed by Namandip Raj
// Based on open-source LLM-Based-Meta-Prompt-Optimization-System (Apache-2.0)

import { motion, useReducedMotion } from 'motion/react';

interface MetaForgeLogoProps {
  size?: number;
  variant?: 'flat' | '3d';
  className?: string;
}

/**
 * Custom geometric emblem representing prompt transformation,
 * structured refinement, and architectural precision.
 */
export default function MetaForgeLogo({
  size = 32,
  variant = 'flat',
  className = '',
}: MetaForgeLogoProps) {
  const prefersReducedMotion = useReducedMotion();

  if (variant === '3d') {
    return (
      <motion.div
        className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
        style={{
          width: size,
          height: size,
          perspective: '240px',
        }}
        whileHover={prefersReducedMotion ? undefined : { rotateX: 10, rotateY: -12, scale: 1.04 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        aria-hidden="true"
      >
        <div
          className="relative w-full h-full rounded-[22%] shadow-md shadow-[#39537c]/20"
          style={{ transformStyle: 'preserve-3d', backgroundColor: '#455f88' }}
        >
          {/* Back structural rim */}
          <div
            className="absolute inset-0 rounded-[22%] border border-white/15"
            style={{ transform: prefersReducedMotion ? undefined : 'translateZ(-3px)', backgroundColor: '#39537c' }}
          />
          {/* Foreground isometric prism */}
          <svg
            viewBox="0 0 64 64"
            fill="none"
            className="relative w-full h-full"
            style={{ transform: prefersReducedMotion ? undefined : 'translateZ(4px)' }}
          >
            <polygon points="32,49 13,38.5 32,28 51,38.5" fill="#fcf9f8" fillOpacity="0.24" />
            <polygon points="13,30.5 32,41 32,49 13,38.5" fill="#2c4264" fillOpacity="0.82" />
            <polygon points="51,30.5 32,41 32,49 51,38.5" fill="#fcf9f8" fillOpacity="0.16" />
            <polygon
              points="32,41 13,30.5 32,20 51,30.5"
              fill="#39537c"
              stroke="#fcf9f8"
              strokeOpacity="0.55"
              strokeWidth="1.2"
            />
            <polygon points="32,32.5 16,23.5 32,14.5 48,23.5" fill="#fcf9f8" />
            <polyline
              points="24,23.5 32,28 40,23.5"
              stroke="#455f88"
              strokeWidth="2.1"
              strokeLinecap="square"
              strokeLinejoin="miter"
            />
            <line x1="32" y1="14.5" x2="32" y2="20.5" stroke="#455f88" strokeWidth="1.6" strokeLinecap="square" />
          </svg>
        </div>
      </motion.div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="14" fill="#455f88" />
      <polygon points="32,49 13,38.5 32,28 51,38.5" fill="#fcf9f8" fillOpacity="0.25" />
      <polygon points="13,30.5 32,41 32,49 13,38.5" fill="#2c4264" fillOpacity="0.82" />
      <polygon points="51,30.5 32,41 32,49 51,38.5" fill="#fcf9f8" fillOpacity="0.16" />
      <polygon
        points="32,41 13,30.5 32,20 51,30.5"
        fill="#39537c"
        stroke="#fcf9f8"
        strokeOpacity="0.55"
        strokeWidth="1.2"
      />
      <polygon points="32,32.5 16,23.5 32,14.5 48,23.5" fill="#fcf9f8" />
      <polyline
        points="24,23.5 32,28 40,23.5"
        stroke="#455f88"
        strokeWidth="2.1"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
      <line x1="32" y1="14.5" x2="32" y2="20.5" stroke="#455f88" strokeWidth="1.6" strokeLinecap="square" />
    </svg>
  );
}
