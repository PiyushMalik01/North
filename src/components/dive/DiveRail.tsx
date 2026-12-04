'use client';

import type { PublicChallenge } from '@/lib/grader';
import { cn } from '@/lib/utils';
import { SCRATCH_ID } from './scratch';

/** The scratchpad, then every coding challenge, as starting points. */
export function DiveRail({
  challenges,
  selected,
  onSelect,
}: {
  challenges: PublicChallenge[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const items = [
    { id: SCRATCH_ID, title: 'Scratchpad' },
    ...challenges.map((c) => ({ id: c.id, title: c.title })),
  ];
  return (
    <aside className="h-fit rounded-[24px] border border-[var(--line)] bg-[var(--panel)] p-4">
      <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">
        Start from
      </p>
      <div className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto max-lg:max-h-56">
        {items.map((it) => {
          const active = it.id === selected;
          return (
            <button
              key={it.id}
              type="button"
              onClick={() => onSelect(it.id)}
              aria-current={active ? 'true' : undefined}
              className={cn(
                'min-h-[40px] rounded-[14px] px-3 py-2.5 text-left text-[13px] font-semibold leading-snug transition-colors',
                active
                  ? 'bg-[var(--active)] text-[var(--active-fg)]'
                  : 'text-[var(--ink-2)] hover:bg-[var(--panel-2)]'
              )}
            >
              {it.title}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
