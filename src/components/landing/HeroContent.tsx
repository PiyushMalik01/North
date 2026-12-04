'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const rotatingQuestions = [
  'where do I even start?',
  'is my degree going to be enough?',
  'what skills actually matter?',
  'how do I prove what I know?',
];

const ctaBase = 'inline-flex h-12 items-center justify-center rounded-lg px-7 text-base font-medium transition-all duration-150 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

export const HeroContent = () => {
  const [questionIndex, setQuestionIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setQuestionIndex((prev) => (prev + 1) % rotatingQuestions.length), 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div data-hero-content className="relative z-10 mx-auto max-w-[1280px] px-6 pt-16 text-center md:px-12">
      <div data-hero-in className="mb-6 flex h-6 items-center justify-center">
        <span className="mr-1.5 text-sm italic text-[var(--text-secondary)]">&ldquo;</span>
        <AnimatePresence mode="wait">
          <motion.span
            key={questionIndex}
            initial={{ opacity: 0, y: 6, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -6, filter: 'blur(4px)' }}
            transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1] }}
            className="text-sm italic text-[var(--text-secondary)]"
          >
            {rotatingQuestions[questionIndex]}
          </motion.span>
        </AnimatePresence>
        <span className="ml-0.5 text-sm italic text-[var(--text-secondary)]">&rdquo;</span>
      </div>

      <h1
        data-hero-in
        className="text-[clamp(3.25rem,8.2vw+0.25rem,7.5rem)] font-bold leading-[0.92] tracking-[-0.045em] text-[var(--text-primary)] text-balance"
      >
        Find Your{' '}
        <span className="relative inline-block">
          <span className="text-[var(--accent-text)]">Direction.</span>
          <span data-hero-underline className="absolute -bottom-1 left-0 right-0 h-[5px] origin-left bg-[var(--accent)]" />
        </span>
        <br />
        Build Your Future.
      </h1>

      <p
        data-hero-in
        className="mx-auto mt-8 max-w-[620px] text-lg leading-[1.6] text-[var(--text-primary)]/90 lg:text-xl"
      >
        North maps the skills you actually need, tests you on them, and
        builds a profile that proves what you can do - from first semester
        to first job.
      </p>

      <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
        <Link
          data-hero-in
          href="/dashboard"
          className={cn(ctaBase, 'group bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]')}
        >
          Start Your Skill Map
          <svg className="ml-1.5 h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
          </svg>
        </Link>
        <Link
          data-hero-in
          href="/blog"
          className={cn(ctaBase, 'border border-[var(--border-hover)] bg-[var(--background)]/40 text-[var(--text-primary)] backdrop-blur-sm hover:border-[var(--text-secondary)] hover:bg-[var(--surface-1)]')}
        >
          Why North Exists
        </Link>
      </div>
    </div>
  );
};
