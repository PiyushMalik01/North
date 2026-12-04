'use client';

import { useState } from 'react';
import { WEEKDAYS } from '@/lib/planner/schedule';
import { formatMinutes } from '@/lib/planner/life';
import { useSaveMinutes } from '@/lib/planner/usePlanner';

const OPTIONS = Array.from({ length: 25 }, (_, i) => i * 15); // 0 to 6 hours

/** The rail editor for minutes per weekday. */
export function StudyHoursPanel({
  weekMinutes,
  assumed,
}: {
  weekMinutes: number[];
  assumed: boolean;
}) {
  const [draft, setDraft] = useState<number[] | null>(null);
  const save = useSaveMinutes();
  const shown = draft ?? weekMinutes;
  const total = shown.reduce((a, b) => a + b, 0);
  const dirty = draft !== null && draft.some((m, i) => m !== weekMinutes[i]);

  return (
    <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
      <p className="text-[13.5px] font-bold text-[var(--ink)]">Your study hours</p>
      <p className="mt-1 text-[12px] leading-[1.5] text-[var(--ink-2)]">
        {assumed
          ? 'Spread from your weekly hours. Set each day to match your week.'
          : `${formatMinutes(total)} a week. Set a day to 0 to keep it free.`}
      </p>
      <ul className="mt-3 flex flex-col gap-1.5">
        {WEEKDAYS.map((name, i) => (
          <li key={name} className="flex items-center justify-between gap-3">
            <label
              htmlFor={`study-${name}`}
              className="text-[12.5px] font-semibold text-[var(--ink)]"
            >
              {name}
            </label>
            <select
              id={`study-${name}`}
              value={shown[i]}
              onChange={(e) => {
                const next = [...shown];
                next[i] = Number(e.target.value);
                setDraft(next);
              }}
              className="min-h-[36px] rounded-[10px] px-2 text-[12.5px] font-semibold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
              style={{ background: 'var(--panel)', border: '1px solid var(--line-2)' }}
            >
              {OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m === 0 ? 'free' : formatMinutes(m)}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={!dirty || save.isPending}
          onClick={() => save.mutate(shown, { onSuccess: () => setDraft(null) })}
          className="min-h-[40px] flex-1 rounded-full text-[12.5px] font-bold transition-transform hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-50"
          style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
        >
          {save.isPending ? 'Saving...' : 'Save hours'}
        </button>
        {!assumed && (
          <button
            type="button"
            disabled={save.isPending}
            onClick={() => save.mutate([], { onSuccess: () => setDraft(null) })}
            className="min-h-[40px] rounded-full px-3 text-[12px] font-bold text-[var(--ink-2)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
