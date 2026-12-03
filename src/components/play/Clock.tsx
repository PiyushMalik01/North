'use client';

import { Timer } from 'lucide-react';
import { useCountdown } from '@/components/prove/useCountdown';
import type { OpenedPrompt } from '@/lib/play/types';

/**
 * The card's clock, on the server's time. It is not announced every second;
 * running out says so once. Nothing is shown for a calm or untimed card, and
 * running out never blocks the answer.
 */
export function Clock({ opened, offset }: { opened: OpenedPrompt; offset: number }) {
  const left = useCountdown(
    opened.issuedAt,
    opened.windowMs === null ? null : opened.windowMs / 1000,
    offset
  );
  if (opened.calm || left === null) return null;

  return (
    <div className="flex items-center gap-1.5 text-[13px] font-bold tabular-nums text-[var(--ink-2)]">
      <Timer size={14} aria-hidden />
      <span aria-hidden data-testid="clock">
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </span>
      {left === 0 ? (
        <span role="status">Time is up. You can still answer; it will count as late.</span>
      ) : (
        <span className="sr-only">This card is timed.</span>
      )}
    </div>
  );
}
