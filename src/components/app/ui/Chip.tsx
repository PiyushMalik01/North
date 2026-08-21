'use client';

import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { INK, PASTEL, inkAlpha, type PastelKey } from './palette';

interface ChipProps {
  children: React.ReactNode;
  icon?: LucideIcon;
  /** `quiet` = cream tag, `solid` = pastel, `ink` = the black lens. */
  variant?: 'quiet' | 'solid' | 'ink';
  hue?: PastelKey;
  /** Set when the chip sits on a pastel block, so it stays legible. */
  on?: 'ink' | 'theme';
  className?: string;
  title?: string;
}

/** The one small tag: levels, categories, statuses, counts. */
export function Chip({
  children,
  icon: Icon,
  variant = 'quiet',
  hue = 'gold',
  on = 'theme',
  className,
  title,
}: ChipProps) {
  const style: React.CSSProperties =
    variant === 'ink'
      ? { background: 'var(--active)', color: 'var(--active-fg)' }
      : variant === 'solid'
        ? { background: PASTEL[hue].fill, color: INK }
        : on === 'ink'
          ? { background: 'rgba(255,255,255,0.72)', color: INK }
          : { background: 'var(--panel-2)', color: 'var(--ink-2)' };

  return (
    <span
      title={title}
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none',
        className,
      )}
      style={style}
    >
      {Icon && <Icon size={11} strokeWidth={2.2} />}
      {children}
    </span>
  );
}

/** A dot + text status, for states that are not tags (locked, passed, live). */
export function StatusDot({
  color,
  children,
  className,
}: {
  color: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 text-[11.5px] font-semibold', className)}
      style={{ color: 'var(--ink-2)' }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

export { inkAlpha };
