import { Clock3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Meter } from '@/components/app/ui/Meter';
import { clockText } from '@/lib/assessments/sitting';

/** Said aloud only at a few moments, never every second. */
function spoken(left: number): string {
  if (left <= 0) return 'Time is up. Handing in what you have.';
  if (left <= 60) return 'One minute left';
  if (left <= 300) return 'Five minutes left';
  return '';
}

/** The whole-sitting clock, sticky at the top. Fixed width digits, so changing numbers never move the layout. */
const SAVE_TEXT = { saving: 'Saving', saved: 'Saved', retrying: 'Not saved, retrying', idle: '' } as const;

export function SittingClock({ left, lengthSec, save }: { left: number; lengthSec: number; save: keyof typeof SAVE_TEXT }) {
  return (
    <div className="sticky top-2 z-20 mb-4 flex items-center gap-3 rounded-full border border-[var(--line)] bg-[var(--panel)] px-4 py-2.5">
      <Clock3 size={15} strokeWidth={2.2} className="shrink-0 text-[var(--ink-2)]" aria-hidden />
      <span
        aria-hidden
        className={cn(
          'min-w-[4.5ch] text-[15px] font-extrabold tabular-nums',
          left <= 60 ? 'text-[var(--ink)]' : 'text-[var(--ink-2)]'
        )}
      >
        {clockText(left)}
      </span>
      <Meter value={(left / lengthSec) * 100} hue="salmon" className="flex-1" />
      <span role="status" aria-live="polite" className="shrink-0 text-[11px] font-bold text-[var(--ink-2)]">
        {SAVE_TEXT[save]}
      </span>
      <span className="sr-only">Time left in this sitting: {clockText(left)}</span>
      <span role="status" aria-live="polite" className="sr-only">
        {spoken(left)}
      </span>
    </div>
  );
}
