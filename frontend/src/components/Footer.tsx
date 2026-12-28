import { Code2, Terminal } from 'lucide-react';
import { Link } from 'react-router-dom';
import MetaForgeLogo from './MetaForgeLogo';

const REPO_URL = 'https://github.com/Namanraj-0007/LLM-MetaForge';
const UPSTREAM_REPO_URL = 'https://github.com/BhaveshBhakta/LLM-Based-Meta-Prompt-Optimization-System';

export default function Footer() {
  return (
    <footer className="bg-surface-container-low py-12 px-6 md:px-12 border-t border-black/5">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div>
            <div className="text-base font-bold text-on-surface tracking-[0.12em] mb-3 font-headline flex items-center gap-2.5">
              <MetaForgeLogo size={24} variant="flat" />
              <span>LLM MetaForge</span>
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed max-w-md">
              From raw intent to engineered prompts. Developed by{' '}
              <span className="font-semibold text-on-surface">Namandip Raj</span>. Based on the open-source{' '}
              <a
                href={UPSTREAM_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-black/20 hover:text-primary transition-colors"
              >
                LLM-Based Meta-Prompt Optimization System
              </a>{' '}
              (Apache-2.0).
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/optimize"
              aria-label="Open LLM MetaForge workspace"
              className="p-2.5 rounded-lg bg-white border border-black/5 text-on-surface-variant hover:text-primary hover:border-primary/30 transition-colors"
            >
              <Terminal size={17} aria-hidden="true" />
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View LLM-MetaForge repository on GitHub"
              className="p-2.5 rounded-lg bg-white border border-black/5 text-on-surface-variant hover:text-primary hover:border-primary/30 transition-colors"
            >
              <Code2 size={17} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-black/5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="text-[11px] uppercase tracking-widest text-on-surface-variant/70">
            LLM MetaForge · Developed by Namandip Raj
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-6">
            <Link
              to="/"
              className="text-[11px] uppercase tracking-widest text-on-surface-variant hover:text-primary transition-colors"
            >
              Overview
            </Link>
            <Link
              to="/optimize"
              className="text-[11px] uppercase tracking-widest text-on-surface-variant hover:text-primary transition-colors"
            >
              Workspace
            </Link>
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] uppercase tracking-widest text-on-surface-variant hover:text-primary transition-colors"
            >
              GitHub
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
