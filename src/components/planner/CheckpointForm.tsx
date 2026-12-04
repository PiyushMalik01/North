'use client';

import { useState } from 'react';
import type { LifePeriod } from '@/lib/planner/life';
import { useAddCheckpoint } from '@/lib/planner/usePlanner';

/** Adds a checkpoint of the learner's own to one of the periods on screen. */
export function CheckpointForm({ periods }: { periods: LifePeriod[] }) {
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState(0);
  const add = useAddCheckpoint();
  const period = periods[target];

  return (
    <form
      className="rounded-[24px] p-[18px]"
      style={{ background: 'var(--panel-2)' }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!period || !title.trim()) return;
        add.mutate(
          { horizon: period.horizon, day: period.start, title: title.trim() },
          { onSuccess: () => setTitle('') }
        );
      }}
    >
      <p className="text-[13.5px] font-bold text-[var(--ink)]">Add your own checkpoint</p>
      <p className="mt-1 text-[12px] leading-[1.5] text-[var(--ink-2)]">
        Exams, a hackathon, an internship deadline: anything you want to see coming.
      </p>
      <label htmlFor="cp-title" className="mt-3 block text-[12px] font-semibold text-[var(--ink)]">
        What
      </label>
      <input
        id="cp-title"
        value={title}
        maxLength={140}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Mid-semester exams"
        className="mt-1 min-h-[40px] w-full rounded-[12px] px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-3)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line-2)' }}
      />
      <label htmlFor="cp-when" className="mt-3 block text-[12px] font-semibold text-[var(--ink)]">
        When
      </label>
      <select
        id="cp-when"
        value={target}
        onChange={(e) => setTarget(Number(e.target.value))}
        className="mt-1 min-h-[40px] w-full rounded-[12px] px-2 text-[13px] text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line-2)' }}
      >
        {periods.map((p, i) => (
          <option key={`${p.horizon}:${p.start}`} value={i}>
            {p.label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={add.isPending || !title.trim()}
        className="mt-3 min-h-[40px] w-full rounded-full text-[12.5px] font-bold transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-50"
        style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
      >
        {add.isPending ? 'Adding...' : 'Add checkpoint'}
      </button>
    </form>
  );
}
