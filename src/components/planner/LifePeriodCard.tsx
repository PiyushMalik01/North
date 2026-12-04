'use client';

import Link from 'next/link';
import { Check, CircleCheck, Sparkles, Target, Trash2 } from 'lucide-react';
import { Panel } from '@/components/app/ui/Panel';
import type { LifeItem, LifePeriod } from '@/lib/planner/life';
import { useDeleteCheckpoint, useToggleCheckpoint } from '@/lib/planner/usePlanner';
import { cn } from '@/lib/utils';

const SOURCE: Record<LifeItem['source'], string> = {
  plan: 'from your plan',
  suggested: 'suggested',
  mine: 'yours',
};

function Item({ item }: { item: LifeItem }) {
  const toggle = useToggleCheckpoint();
  const remove = useDeleteCheckpoint();
  const mine = item.source === 'mine';
  const busy = toggle.isPending || remove.isPending;

  return (
    <li className="flex items-center gap-3 py-1.5">
      {mine ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={item.done}
          aria-label={`${item.done ? 'Untick' : 'Tick'} ${item.label}`}
          disabled={busy}
          onClick={() => toggle.mutate({ id: item.id, done: !item.done })}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-60"
          style={{
            background: item.done ? 'var(--active)' : 'transparent',
            color: 'var(--active-fg)',
            border: item.done ? 'none' : '1.5px solid var(--line-2)',
          }}
        >
          {item.done && <Check size={18} strokeWidth={2.6} aria-hidden />}
        </button>
      ) : (
        <span
          aria-hidden
          className="flex h-11 w-11 shrink-0 items-center justify-center"
          style={{ color: item.done ? 'var(--ink)' : 'var(--ink-3)' }}
        >
          {item.done ? (
            <CircleCheck size={18} strokeWidth={2.2} />
          ) : item.source === 'plan' ? (
            <Target size={16} strokeWidth={2} />
          ) : (
            <Sparkles size={16} strokeWidth={2} />
          )}
        </span>
      )}
      <span className="min-w-0 flex-1">
        {item.href ? (
          <Link
            href={item.href}
            className={cn(
              'text-[13.5px] font-semibold text-[var(--ink)] hover:underline',
              item.done && 'line-through'
            )}
          >
            {item.label}
          </Link>
        ) : (
          <span
            className={cn(
              'text-[13.5px] font-semibold text-[var(--ink)]',
              item.done && 'line-through'
            )}
          >
            {item.label}
          </span>
        )}
        <span className="block text-[11px] font-semibold text-[var(--ink-3)]">
          {SOURCE[item.source]}
        </span>
      </span>
      {mine && (
        <button
          type="button"
          aria-label={`Delete ${item.label}`}
          disabled={busy}
          onClick={() => remove.mutate(item.id)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] text-[var(--ink-3)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
        >
          <Trash2 size={16} aria-hidden />
        </button>
      )}
    </li>
  );
}

/** One period of the life planner and its checkpoints. */
export function LifePeriodCard({ period, empty }: { period: LifePeriod; empty: string }) {
  return (
    <Panel tone="white" radius={24} className="h-full">
      <h3 className="text-[15px] font-bold text-[var(--ink)]">{period.label}</h3>
      {period.items.length === 0 ? (
        <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">{empty}</p>
      ) : (
        <ul className="mt-1.5">
          {period.items.map((i) => (
            <Item key={i.id} item={i} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
