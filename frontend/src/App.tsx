/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * LLM MetaForge — Developed by Namandip Raj
 */

import { lazy, Suspense, useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Transformation from './components/Transformation';
import Features from './components/Features';
import HowItWorks from './components/HowItWorks';
import CTA from './components/CTA';
import Footer from './components/Footer';

const Optimizer = lazy(() => import('./components/Optimizer'));

function WorkspaceFallback() {
  return (
    <div className="pt-32 pb-20 px-6 min-h-screen bg-surface flex items-start justify-center">
      <p role="status" className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">
        Loading LLM MetaForge Studio...
      </p>
    </div>
  );
}

function PageTitleSync() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname === '/optimize') {
      document.title = 'Studio Workspace | LLM MetaForge';
    } else {
      document.title = 'LLM MetaForge | Prompt Engineering Studio';
    }
  }, [pathname]);

  return null;
}

function LandingPage() {
  return (
    <>
      <Hero />
      <Transformation />
      <Features />
      <HowItWorks />
      <CTA />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <PageTitleSync />
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-grow focus:outline-none">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route
                path="/optimize"
                element={
                  <Suspense fallback={<WorkspaceFallback />}>
                    <Optimizer />
                  </Suspense>
                }
              />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </MotionConfig>
  );
}
