'use client';

import { useRef, type KeyboardEvent } from 'react';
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
  // Hit area of 44px or more: an overlay reaches past each tab by exactly the list's padding,
  // so the scroller never clips it. The list's negative margin hands that room back, so the
  // wrapper (which takes the caller's classes) stays exactly as tall as a pill.
  const room = size === 'md' ? '-my-[5px] py-[5px]' : '-my-[7px] py-[7px]';
  const reach = size === 'md' ? 'after:-inset-y-[5px]' : 'after:-inset-y-[7px]';
  const ref = useRef<HTMLDivElement>(null);
  // The selected tab is the only tab stop; with no match the first one stays reachable.
  const stop = Math.max(0, options.findIndex((o) => o.value === value));

  // WAI-ARIA tabs, manual activation: arrows only move focus (Enter or Space
  // activates), so a row of links does not navigate on every arrow press.
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const tabs = Array.from(ref.current?.querySelectorAll<HTMLElement>('[role="tab"]') ?? []);
    const at = tabs.indexOf(document.activeElement as HTMLElement);
    if (at < 0) return;
    // A link does not answer Space on its own; a tab must.
    if (e.key === ' ' && tabs[at] instanceof HTMLAnchorElement) {
      e.preventDefault();
      tabs[at].click();
      return;
    }
    const to =
      e.key === 'ArrowRight' ? (at + 1) % tabs.length
      : e.key === 'ArrowLeft' ? (at - 1 + tabs.length) % tabs.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? tabs.length - 1
      : -1;
    if (to < 0) return;
    e.preventDefault();
    tabs[to].focus();
  }

  return (
    <div className={cn('flow-root min-w-0 max-w-full', className)}>
      <div
        ref={ref}
        role="tablist"
        aria-label={ariaLabel}
        onKeyDown={onKeyDown}
        className={cn('no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto px-1', room)}
      >
        {options.map((opt, i) => {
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
            'after:absolute after:inset-x-0 after:content-[""]',
            reach,
            pad,
          );
          const style = { color: active ? 'var(--active-fg)' : 'var(--ink)' };

          return opt.href ? (
            <Link
              key={opt.value}
              href={opt.href}
              role="tab"
              aria-selected={active}
              tabIndex={i === stop ? 0 : -1}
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
              tabIndex={i === stop ? 0 : -1}
              onClick={() => onChange?.(opt.value)}
              className={classes}
              style={style}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </div>
  );
}
