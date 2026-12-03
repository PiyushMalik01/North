'use client';

import { cn } from '@/lib/utils';
import { Explain } from './Explain';
import { INK, inkAlpha } from './palette';

interface StatProps {
  /** The number itself. Keep it short - three characters reads best. */
  value: React.ReactNode;
  /** The unit, in the learner's words: `days`, `xp`, `of 11`. */
  unit?: string;
  /** What the number counts. Always required - a bare number means nothing. */
  label: string;
  /** Optional longer explanation, shown on hover / focus. */
  hint?: string;
  /** `ink` for pastel blocks, `theme` for white panels. */
  on?: 'ink' | 'theme';
  className?: string;
}

/**
 * One labelled figure. Every number in the app goes through this, so a stat is
 * never shown without saying what it counts, and anything that needs a
 * sentence of explanation can carry one.
 */
export function Stat({ value, unit, label, hint, on = 'ink', className }: StatProps) {
  const valueColor = on === 'ink' ? INK : 'var(--ink)';
  const labelColor = on === 'ink' ? inkAlpha(0.5) : 'var(--ink-3)';

  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-[17px] leading-none" style={{ color: valueColor }}>
        <span className="font-extrabold tabular-nums">{value}</span>
        {unit && <span className="ml-1 text-[12.5px] font-semibold">{unit}</span>}
      </p>
      {/* Labels wrap rather than truncate: "days this week" clipped to
          "DAYS THIS …" on a phone is worse than two short lines. */}
      <p
        className="mt-1.5 flex items-start gap-1 text-[9.5px] font-bold uppercase leading-[1.3] tracking-[0.07em]"
        style={{ color: labelColor }}
      >
        <span>{label}</span>
        {hint && <Explain text={hint} on={on} />}
      </p>
    </div>
  );
}
