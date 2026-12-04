'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { easeOut } from '../motion';

/**
 * Fades and lifts its children in once, a little later for each `index`, so a
 * page's panels arrive in order. Transform and opacity only; with reduced
 * motion the final state is there from the first frame.
 */
export function Reveal({
  index = 0,
  as = 'div',
  className,
  children,
}: {
  index?: number;
  as?: 'div' | 'section' | 'li' | 'aside';
  className?: string;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  return (
    <Comp
      initial={reduce ? false : { y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4, delay: Math.min(index, 8) * 0.06, ease: easeOut }}
      className={className}
    >
      {children}
    </Comp>
  );
}
