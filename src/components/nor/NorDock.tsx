'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { NorPanel } from './NorPanel';

/**
 * Nor, docked to the corner of every internal page.
 *
 * It lives in the app shell rather than on a single screen, because the useful
 * question is almost always about the page you are already on. The panel is
 * mounted only while open, so a learner who never opens it pays nothing: no
 * request, no stream, no provider call.
 */
export function NorDock() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);

  // The panel takes the whole lower half on a phone; stop the page behind it
  // from scrolling underneath.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    const narrow = window.matchMedia('(max-width: 640px)').matches;
    if (narrow) document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Nor answers a signed-in learner; the public skill pages show no dock.
  if (!session?.user) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 print:hidden flex flex-col items-end gap-3 sm:bottom-5 sm:right-5">
      <AnimatePresence>
        {open && (
          <div className="pointer-events-auto">
            <NorPanel onClose={() => setOpen(false)} />
          </div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={open ? 'Close Nor' : 'Ask Nor'}
        whileTap={{ scale: 0.96 }}
        className="pointer-events-auto flex h-12 items-center gap-2 rounded-full pl-4 pr-4 text-[13px] font-bold"
        style={{
          background: 'var(--active)',
          color: 'var(--active-fg)',
          boxShadow: '0 10px 26px rgba(27, 25, 23, 0.26)',
        }}
      >
        <Sparkles size={16} strokeWidth={2.4} />
        {!open && <span>nor</span>}
      </motion.button>
    </div>
  );
}
