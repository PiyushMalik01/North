'use client';

import { useId, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { inkAlpha } from './palette';

/**
 * A tiny "what is this?" affordance next to a metric.
 *
 * Nothing in the app should show a number whose meaning a new user has to
 * guess. Where the label alone cannot carry it, this puts one plain sentence a
 * hover or a keyboard focus away — no modal, no docs page.
 */
export function Explain({ text, on = 'theme' }: { text: string; on?: 'ink' | 'theme' }) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const id = useId();

  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        aria-label="What does this mean?"
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((o) => !o)}
        className="flex h-[13px] w-[13px] items-center justify-center rounded-full text-[8.5px] font-bold leading-none transition-opacity hover:opacity-100"
        style={{
          background: on === 'ink' ? inkAlpha(0.12) : 'var(--panel-2)',
          color: on === 'ink' ? inkAlpha(0.7) : 'var(--ink-2)',
          border: on === 'ink' ? 'none' : '1px solid var(--line)',
        }}
      >
        ?
      </button>
      <AnimatePresence>
        {open && (
          <motion.span
            id={id}
            role="tooltip"
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-[18px] left-1/2 z-40 w-[210px] -translate-x-1/2 rounded-[12px] px-3 py-2 text-[11.5px] font-medium normal-case leading-[1.45] tracking-normal"
            style={{
              background: 'var(--active)',
              color: 'var(--active-fg)',
              boxShadow: '0 12px 28px -12px rgba(27,25,23,0.45)',
            }}
          >
            {text}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
