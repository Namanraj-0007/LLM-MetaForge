import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import MetaForgeLogo from './MetaForgeLogo';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const isOptimizePage = location.pathname === '/optimize';

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <header
      className={`fixed top-0 w-full z-40 transition-all duration-300 ${
        isScrolled
          ? 'bg-surface/95 backdrop-blur-sm border-b border-black/5 h-16'
          : 'bg-surface/80 h-20'
      }`}
    >
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 bg-primary text-white px-4 py-2 rounded-lg text-sm font-semibold shadow-lg"
      >
        Skip to main content
      </a>

      <div className="flex justify-between items-center h-full px-6 md:px-12 max-w-7xl mx-auto">
        <Link to="/" className="text-lg sm:text-xl font-bold tracking-tighter text-on-surface flex items-center gap-2.5">
          <MetaForgeLogo size={30} variant="3d" />
          <span className="font-headline">LLM MetaForge</span>
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
          <Link
            to="/"
            className={`text-sm font-medium transition-colors ${
              !isOptimizePage ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Overview
          </Link>
          <Link
            to="/optimize"
            className={`text-sm font-medium transition-colors ${
              isOptimizePage ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Workspace
          </Link>
        </nav>

        <div className="flex items-center gap-4">
          {isOptimizePage ? (
            <button
              type="button"
              onClick={() => navigate('/')}
              className="hidden md:flex items-center gap-2 bg-surface-container-high hover:bg-surface-container-low text-on-surface px-5 py-2 rounded-lg text-sm font-medium transition-colors border border-black/5"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to Home
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/optimize')}
              className="hidden md:block bg-primary hover:bg-primary-dim text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors active:scale-[0.99]"
            >
              Open Workspace
            </button>
          )}

          <button
            type="button"
            className="md:hidden p-2 rounded-lg text-on-surface hover:bg-surface-container-low"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {isMobileMenuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="absolute top-full left-0 w-full bg-surface border-b border-black/10 p-6 md:hidden flex flex-col gap-3 shadow-xl"
          >
            <Link
              to="/"
              className="py-2 text-sm font-medium text-on-surface hover:text-primary"
            >
              Overview
            </Link>
            <Link
              to="/optimize"
              className="py-2 text-sm font-medium text-on-surface hover:text-primary"
            >
              Workspace
            </Link>
            {isOptimizePage ? (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full flex items-center justify-center gap-2 bg-surface-container-high text-on-surface py-3 rounded-lg font-medium mt-1 border border-black/5 text-sm"
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back to Home
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/optimize')}
                className="w-full bg-primary text-white py-3 rounded-lg font-medium mt-1 text-sm"
              >
                Open Workspace
              </button>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
