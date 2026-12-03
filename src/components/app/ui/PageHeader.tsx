'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ZONE_META } from '../nav';
import { INK, PASTEL } from './palette';

interface PageHeaderProps {
  /**
   * Zone id (`trace`, `prove`, …). Renders the brand word as a pastel chip with
   * its icon, so the invented name is always introduced rather than assumed.
   */
  zone?: string;
  /**
   * The plain-English headline. Defaults to the zone's plain name - say what
   * this page is, in words a first-year student already knows.
   */
  title?: React.ReactNode;
  /** One sentence explaining what you do here. Defaults to the zone blurb. */
  lead?: React.ReactNode;
  /** Right-aligned actions. */
  actions?: React.ReactNode;
  className?: string;
}

/**
 * The single page heading used by every zone: a zone chip, a plain-English
 * title, one explanatory line, and optional actions. One size, one casing, one
 * rhythm - the thing the app was missing most.
 */
export function PageHeader({ zone, title, lead, actions, className }: PageHeaderProps) {
  const meta = zone ? ZONE_META[zone] : undefined;
  const reduce = useReducedMotion();
  const Icon = meta?.icon;
  const pal = PASTEL[meta?.hue ?? 'gold'];

  return (
    <motion.header
      initial={reduce ? false : { y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.21, 0.6, 0.35, 1] }}
      className={cn('mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3', className)}
    >
      <div className="min-w-0">
        {meta && zone && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-[11.5px] font-bold lowercase"
            style={{ background: pal.fill, color: INK }}
          >
            <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white/70">
              {Icon && <Icon size={11} strokeWidth={2.2} />}
            </span>
            {zone}
          </span>
        )}
        <h1
          className={cn(
            'text-[26px] font-extrabold leading-[1.12] tracking-[-0.02em] text-[var(--ink)] sm:text-[30px]',
            meta && 'mt-2',
          )}
        >
          {title ?? meta?.plain}
        </h1>
        <p className="mt-1.5 max-w-[62ch] text-[13.5px] leading-[1.55] text-[var(--ink-2)]">
          {lead ?? meta?.blurb}
        </p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </motion.header>
  );
}
