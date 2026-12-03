import { Clock3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Meter } from '@/components/app/ui/Meter';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/** Said aloud only at a few moments, so a screen reader is not read the clock every second. */
function spoken(left: number): string {
  if (left === 0) return 'Time is up. Submitting your answers.';
  if (left <= 10) return '10 seconds left';
  if (left <= 30) return '30 seconds left';
  return 'The clock is running';
}

/** The visible clock. Fixed width digits, so the numbers changing never move the layout. */
export function CountdownBar({ left, limitSec }: { left: number; limitSec: number }) {
  const urgent = left <= 10;
  return (
    <div className="sticky top-2 z-10 flex items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--panel)] px-4 py-2.5">
      <Clock3 size={15} strokeWidth={2.2} className="shrink-0 text-[var(--ink-2)]" />
      <span
        aria-hidden
        className={cn(
          'min-w-[3.5ch] text-[15px] font-extrabold tabular-nums',
          urgent ? 'text-[var(--ink)]' : 'text-[var(--ink-2)]'
        )}
      >
        {clock(left)}
      </span>
      <Meter value={(left / limitSec) * 100} hue="salmon" className="flex-1" />
      <span role="status" aria-live="polite" className="sr-only">
        {spoken(left)}
      </span>
    </div>
  );
}
