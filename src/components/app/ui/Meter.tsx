'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { INK, PASTEL, inkAlpha, type PastelKey } from './palette';

interface MeterProps {
  /** 0-100. */
  value: number;
  /** Text on the left of the track. */
  label?: React.ReactNode;
  /** Text on the right — say what the percentage is *of*. */
  caption?: React.ReactNode;
  hue?: PastelKey;
  height?: number;
  /** `ink` when the meter sits on a pastel block. */
  on?: 'ink' | 'theme';
  className?: string;
}

/**
 * The one progress bar in the app. Always announces its own value to assistive
 * tech, and always ships with a caption saying what the fraction counts.
 */
export function Meter({
  value,
  label,
  caption,
  hue = 'blue',
  height = 6,
  on = 'theme',
  className,
}: MeterProps) {
  const reduce = useReducedMotion();
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const track = on === 'ink' ? inkAlpha(0.16) : 'var(--panel-2)';
  const fill = on === 'ink' ? INK : PASTEL[hue].deco;

  return (
    <div className={cn('w-full', className)}>
      {(label || caption) && (
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          {label && (
            <span
              className="truncate text-[12px] font-semibold"
              style={{ color: on === 'ink' ? INK : 'var(--ink)' }}
            >
              {label}
            </span>
          )}
          {caption && (
            <span
              className="shrink-0 text-[11.5px] font-medium tabular-nums"
              style={{ color: on === 'ink' ? inkAlpha(0.55) : 'var(--ink-2)' }}
            >
              {caption}
            </span>
          )}
        </div>
      )}
      <span
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={typeof label === 'string' ? label : 'Progress'}
        className="block w-full overflow-hidden rounded-full"
        style={{ height, background: track }}
      >
        <motion.span
          className="block h-full rounded-full"
          style={{ background: fill }}
          initial={reduce ? false : { width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.7, ease: [0.21, 0.6, 0.35, 1] }}
        />
      </span>
    </div>
  );
}
