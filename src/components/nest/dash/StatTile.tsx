import { INK } from '@/components/app/ui/palette';
import { Explain } from '@/components/app/ui/Explain';
import { useLoadStatus } from '@/lib/dashboard/metrics';
import { useActivityStatus } from '@/lib/activity/useActivity';

/** A figure, or a dash until the learner's progress has actually loaded. */
export function useFigure(source: 'progress' | 'activity' = 'progress') {
  const progress = useLoadStatus() === 'ready';
  const activity = useActivityStatus() === 'ready';
  const ready = source === 'progress' ? progress : activity;
  return <T,>(value: T): T | '-' => (ready ? value : '-');
}

/** One pastel tile: a title with its explanation, a decorative glyph, and the figures. */
export function Tile({
  fill,
  title,
  hint,
  children,
  glyph,
}: {
  fill: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
  glyph?: React.ReactNode;
}) {
  return (
    <section
      className="relative flex flex-col overflow-hidden rounded-[24px] p-5 shadow-[inset_0_0_0_1px_rgba(27,25,23,0.04),0_10px_22px_-18px_rgba(27,25,23,0.3)] sm:p-6"
      style={{ background: fill, color: INK }}
    >
      {glyph}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <h2 className="flex items-center gap-1.5 text-[16px] font-bold tracking-[-0.01em]">
          {title}
          {hint && <Explain text={hint} on="ink" />}
        </h2>
        {children}
      </div>
    </section>
  );
}
