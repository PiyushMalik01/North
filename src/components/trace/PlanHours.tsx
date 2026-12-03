'use client';

import { useState } from 'react';

interface PlanHoursProps {
  weeklyHours: number;
  saving: boolean;
  onSave: (hours: number) => void;
}

/** A small control for the hours a week the plan is built on. */
export function PlanHours({ weeklyHours, saving, onSave }: PlanHoursProps) {
  const [draft, setDraft] = useState(String(weeklyHours));
  const hours = Number(draft);
  const valid = Number.isInteger(hours) && hours >= 1 && hours <= 80;

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid && hours !== weeklyHours) onSave(hours);
      }}
    >
      <label htmlFor="plan-hours" className="text-[12.5px] font-semibold text-[var(--ink-2)]">
        Hours a week
      </label>
      <input
        id="plan-hours"
        type="number"
        inputMode="numeric"
        min={1}
        max={80}
        aria-invalid={!valid}
        aria-describedby={valid ? undefined : 'plan-hours-hint'}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        className="h-8 w-16 rounded-full bg-[var(--panel-2)] px-3 text-[13px] font-bold tabular-nums text-[var(--ink)]"
        style={{ border: '1px solid var(--line-2)' }}
      />
      <button
        type="submit"
        disabled={saving || !valid || hours === weeklyHours}
        className="rounded-full px-3 py-1.5 text-[12px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--panel-2)] disabled:opacity-40"
        style={{ border: '1px solid var(--line-2)' }}
      >
        {saving ? 'Saving' : 'Update'}
      </button>
      {!valid && (
        <span id="plan-hours-hint" role="alert" className="text-[12px] text-[var(--ink-2)]">
          Whole number, 1 to 80
        </span>
      )}
    </form>
  );
}
