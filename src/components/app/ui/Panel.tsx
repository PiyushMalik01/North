'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { INK, PASTEL, type PastelKey } from './palette';

type Tone = 'white' | 'cream' | PastelKey;

const MOTION = {
  div: motion.div,
  article: motion.article,
  section: motion.section,
  li: motion.li,
} as const;

interface PanelProps {
  /** `white` (default card), `cream` (nested/secondary), or a pastel block. */
  tone?: Tone;
  /** Corner radius. 24 for top-level cards, 18 for nested. */
  radius?: 24 | 18 | 14;
  /** Adds the standard inner padding. */
  padded?: boolean;
  /** Lifts on hover - only for panels that are actually clickable. */
  interactive?: boolean;
  as?: 'div' | 'article' | 'section' | 'li';
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * The one card surface in the app: a flat rounded block. White by default,
 * cream when nested inside a white panel, or a solid pastel when the card is
 * carrying a headline number. No glass, no gradients; a white card gets a
 * hairline and one soft shadow so it sits on the cream like paper.
 */
export function Panel({
  tone = 'white',
  radius = 24,
  padded = true,
  interactive = false,
  as = 'div',
  className,
  style,
  children,
}: PanelProps) {
  const reduce = useReducedMotion();
  const Comp = MOTION[as];

  const background =
    tone === 'white' ? 'var(--panel)' : tone === 'cream' ? 'var(--panel-2)' : PASTEL[tone].fill;
  const isPastel = tone !== 'white' && tone !== 'cream';

  return (
    <Comp
      whileHover={interactive && !reduce ? { y: -3 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      className={cn('relative overflow-hidden', padded && 'p-5',
        tone === 'white' && 'shadow-[0_1px_2px_rgba(27,25,23,0.04),0_14px_28px_-22px_rgba(27,25,23,0.28)]', className)}
      style={{
        background,
        borderRadius: radius,
        color: isPastel ? INK : undefined,
        border: tone === 'white' ? '1px solid var(--line)' : undefined,
        ...style,
      }}
    >
      {children}
    </Comp>
  );
}

/** A panel's title line. */
export function PanelTitle({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <h3 className={cn('text-[16px] font-bold tracking-[-0.015em]', className)}>{children}</h3>
  );
}
