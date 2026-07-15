'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { rise } from '../motion';

interface PageHeaderProps {
  /** Small eyebrow above the title (often the zone name). */
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Right-aligned actions (buttons, filters). */
  actions?: React.ReactNode;
  className?: string;
}

/**
 * The standard page heading: an optional eyebrow, a big lowercase display
 * title, a muted subtitle, and optional right-side actions. Rises in on mount.
 */
export function PageHeader({ eyebrow, title, subtitle, actions, className }: PageHeaderProps) {
  return (
    <motion.header
      variants={rise}
      initial="hidden"
      animate="show"
      className={cn('mb-6 flex flex-wrap items-end justify-between gap-4', className)}
    >
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--text-muted)]">
            {eyebrow}
          </p>
        )}
        <h1 className="font-[family-name:var(--font-oswald)] text-2xl font-bold lowercase leading-tight tracking-tight text-[var(--text-primary)] sm:text-[28px]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-xl text-sm text-[var(--text-secondary)]">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </motion.header>
  );
}
