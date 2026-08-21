'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { springIndicator } from '../motion';

export interface PillOption {
  value: string;
  label: string;
  icon?: LucideIcon;
  /** Small trailing count, e.g. how many items the filter would show. */
  count?: number;
  /** Renders as a link instead of a button. */
  href?: string;
}

interface PillsProps {
  options: PillOption[];
  value: string;
  onChange?: (value: string) => void;
  /**
   * Unique id so two pill rows on one screen don't fight over the same spring
   * indicator.
   */
  layoutId: string;
  /** `md` for page-level tabs, `sm` for in-card filters. */
  size?: 'md' | 'sm';
  ariaLabel: string;
  className?: string;
}

/**
 * The one pill row in the app: a black lens that springs to the active option.
 * Used for the zone sub-nav, page tabs and in-page filters alike, so a tab
 * always looks like a tab no matter which screen you are on.
 */
export function Pills({
  options,
  value,
  onChange,
  layoutId,
  size = 'md',
  ariaLabel,
  className,
}: PillsProps) {
  const pad = size === 'md' ? 'px-4 py-2 text-[13px]' : 'px-3 py-1.5 text-[12px]';

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn('no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1', className)}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        const inner = (
          <>
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full"
                style={{ background: 'var(--active)' }}
                transition={springIndicator}
              />
            )}
            {!active && (
              <span
                className="absolute inset-0 rounded-full"
                style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
              />
            )}
            {Icon && <Icon size={14} strokeWidth={2} className="relative z-[1]" />}
            <span className="relative z-[1]">{opt.label}</span>
            {opt.count != null && (
              <span
                className="relative z-[1] text-[11px] font-semibold tabular-nums"
                style={{ opacity: 0.6 }}
              >
                {opt.count}
              </span>
            )}
          </>
        );

        const classes = cn(
          'relative flex shrink-0 items-center gap-1.5 rounded-full font-semibold transition-colors',
          pad,
        );
        const style = { color: active ? 'var(--active-fg)' : 'var(--ink)' };

        return opt.href ? (
          <Link
            key={opt.value}
            href={opt.href}
            role="tab"
            aria-selected={active}
            className={classes}
            style={style}
          >
            {inner}
          </Link>
        ) : (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange?.(opt.value)}
            className={classes}
            style={style}
          >
            {inner}
          </button>
        );
      })}
    </div>
  );
}
