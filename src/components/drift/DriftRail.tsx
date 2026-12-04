import { Waves } from 'lucide-react';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { KINDS, KIND_META } from './kinds';

/** The shelf count, and what each kind of signal means. */
export function DriftRail({ savedCount }: { savedCount: number }) {
  return (
    <>
      <div
        className="rounded-[24px] p-[18px]"
        style={{ background: PASTEL.peach.fill, color: INK }}
      >
        <p
          className="text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Your shelf
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {savedCount}
          <span className="ml-1.5 text-[14px] font-bold">saved</span>
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          The shelf is yours alone. Nothing expires off it, so it is a safe place to park an article
          you have no time for right now.
        </p>
      </div>

      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">What each kind means</p>
        <ul className="mt-3 flex flex-col gap-2.5">
          {KINDS.map((k) => {
            const meta = KIND_META[k];
            const Icon = meta.icon;
            return (
              <li key={k} className="flex items-start gap-2.5">
                <span
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px]"
                  style={{ background: PASTEL[meta.hue].fill, color: INK }}
                >
                  <Icon size={12} strokeWidth={2.2} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-bold text-[var(--ink)]">
                    {meta.label}
                  </span>
                  <span className="block text-[11.5px] leading-[1.4] text-[var(--ink-2)]">
                    {meta.why}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        className="flex items-center gap-2.5 rounded-[24px] p-[18px]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <Waves size={16} strokeWidth={2} className="shrink-0 text-[var(--ink-3)]" />
        <p className="text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
          Built from North itself: events you can see, open challenges, the skill tests students
          passed this week, the job market and your college. Nothing here is invented.
        </p>
      </div>
    </>
  );
}
