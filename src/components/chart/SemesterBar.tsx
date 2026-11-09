'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useAcademicsMutation } from '@/lib/academics/hooks';
import type { SemesterDTO } from '@/lib/academics/types';
import { cn } from '@/lib/utils';
import { ActionButton, ChartDialog, FormActions, SelectField, messageOf } from '@/components/app/ui/form';

const NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);

/**
 * Which semester the student is looking at, and which one they are in now.
 * Picking a pill views it; "Make current" moves the dashboard's focus there.
 */
export function SemesterBar({
  semesters,
  viewingId,
  onView,
}: {
  semesters: SemesterDTO[];
  viewingId: string | null;
  onView: (id: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const viewing = semesters.find((s) => s.id === viewingId) ?? null;
  const makeCurrent = useAcademicsMutation((id: string) => ({
    url: `/api/academics/semesters/${id}`,
    method: 'PATCH',
    body: { isCurrent: true },
  }));

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Semesters" className="flex flex-wrap gap-2">
        {semesters.map((s) => {
          const active = s.id === viewingId;
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={active}
              onClick={() => onView(s.id)}
              className={cn(
                'inline-flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2',
                active
                  ? 'bg-[var(--active)] text-[var(--active-fg)]'
                  : 'bg-[var(--panel)] text-[var(--ink)] ring-1 ring-[var(--line)] hover:bg-[var(--panel-2)]'
              )}
            >
              Sem {s.number}
              {s.isCurrent && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                    active ? 'bg-white/20' : 'bg-[var(--c-mint)] text-[var(--ink)]'
                  )}
                >
                  now
                </span>
              )}
            </button>
          );
        })}
      </div>

      <ActionButton tone="quiet" onClick={() => setAdding(true)} aria-label="Add a semester">
        <Plus size={16} strokeWidth={2.4} aria-hidden />
        Semester
      </ActionButton>

      {viewing && !viewing.isCurrent && (
        <ActionButton
          tone="quiet"
          className="ml-auto"
          disabled={makeCurrent.isPending}
          onClick={() => makeCurrent.mutate(viewing.id)}
        >
          Make Sem {viewing.number} current
        </ActionButton>
      )}

      <AddSemesterDialog
        open={adding}
        onOpenChange={setAdding}
        taken={semesters.map((s) => s.number)}
        onAdded={onView}
      />
    </div>
  );
}

export function AddSemesterDialog({
  open,
  onOpenChange,
  taken,
  onAdded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taken: number[];
  onAdded?: (id: string) => void;
}) {
  const free = NUMBERS.filter((n) => !taken.includes(n));
  const [number, setNumber] = useState<number>(free[0] ?? 1);
  const [current, setCurrent] = useState(taken.length === 0);
  const add = useAcademicsMutation((vars: { number: number; isCurrent: boolean }) => ({
    url: '/api/academics/semesters',
    method: 'POST',
    body: vars,
  }));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    add.mutate(
      { number, isCurrent: current },
      {
        onSuccess: (snap) => {
          const created = snap.semesters.find((s) => s.number === number);
          if (created) onAdded?.(created.id);
          onOpenChange(false);
        },
      }
    );
  }

  return (
    <ChartDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add a semester"
      description="Semesters hold your subjects and their grades. Your CGPA is worked out across all of them."
    >
      <form onSubmit={submit} className="space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Semester"
            value={number}
            onChange={(e) => setNumber(Number(e.target.value))}
          >
            {free.map((n) => (
              <option key={n} value={n}>
                Semester {n}
              </option>
            ))}
          </SelectField>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 self-end rounded-[14px] bg-[var(--panel-2)] px-4 py-3 text-[13.5px] font-semibold text-[var(--ink)]">
            <input
              type="checkbox"
              checked={current}
              onChange={(e) => setCurrent(e.target.checked)}
              className="h-5 w-5 accent-[var(--ink)]"
            />
            This is my current semester
          </label>
        </div>
        <FormActions
          onCancel={() => onOpenChange(false)}
          submitLabel="Add semester"
          pending={add.isPending}
          error={add.error ? messageOf(add.error) : null}
        />
      </form>
    </ChartDialog>
  );
}
