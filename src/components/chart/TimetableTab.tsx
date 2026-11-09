'use client';

import { useState } from 'react';
import { CalendarDays, Plus } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { WEEKDAYS, formatHHMM, isoWeekday } from '@/lib/academics/time';
import type { AcademicsSnapshot, SemesterDTO, SlotDTO } from '@/lib/academics/types';
import { cn } from '@/lib/utils';
import { ActionButton } from '@/components/app/ui/form';
import { SlotDialog } from './SlotDialog';

/**
 * The week as columns, one per teaching day. Weekends only appear once a class
 * is put on them, so a Monday-to-Friday college is not shown two empty days.
 */
export function TimetableTab({
  data,
  semester,
}: {
  data: AcademicsSnapshot;
  semester: SemesterDTO;
}) {
  const [editing, setEditing] = useState<{ slot: SlotDTO | null; weekday?: number } | null>(null);
  const subjects = data.subjects.filter((s) => s.semesterId === semester.id);
  const subjectById = new Map(subjects.map((s) => [s.id, s]));
  const slots = data.slots.filter((s) => subjectById.has(s.subjectId));
  const today = isoWeekday(new Date());

  const days = WEEKDAYS.filter((d) => d.value <= 5 || slots.some((s) => s.weekday === d.value));

  if (subjects.length === 0) {
    return (
      <EmptyState
        icon={CalendarDays}
        hue="green"
        title="Add subjects first"
        body={`A class belongs to a subject. Add Sem ${semester.number}'s subjects on the Subjects tab, then come back to place them in the week.`}
        action={{ label: 'Go to subjects', href: '/chart' }}
      />
    );
  }

  return (
    <>
      <div
        className={cn(
          'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3',
          days.length <= 5 ? '2xl:grid-cols-5' : '2xl:grid-cols-6'
        )}
      >
        {days.map((d) => {
          const daySlots = slots
            .filter((s) => s.weekday === d.value)
            .sort((a, b) => a.startMinute - b.startMinute);
          const isToday = d.value === today;
          return (
            <section
              key={d.value}
              aria-label={d.long}
              className={cn(
                'flex flex-col rounded-[22px] p-3',
                isToday
                  ? 'bg-[var(--c-green)]/35 ring-2 ring-[var(--c-green-d)]'
                  : 'bg-[var(--panel)] ring-1 ring-[var(--line)]'
              )}
            >
              <h3 className="flex items-center justify-between px-1.5 pb-2.5 pt-1 text-[13px] font-extrabold text-[var(--ink)]">
                {d.long}
                {isToday && (
                  <span className="rounded-full bg-[var(--active)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--active-fg)]">
                    today
                  </span>
                )}
              </h3>
              <ul className="flex flex-1 flex-col gap-2">
                {daySlots.map((slot) => {
                  const subject = subjectById.get(slot.subjectId);
                  return (
                    <li key={slot.id}>
                      <button
                        type="button"
                        onClick={() => setEditing({ slot })}
                        aria-label={`Edit ${subject?.name ?? 'class'}, ${d.long} ${formatHHMM(slot.startMinute)}`}
                        className="w-full rounded-[14px] bg-[var(--panel-2)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                      >
                        <span className="block text-[11.5px] font-bold tabular-nums text-[var(--ink-2)]">
                          {formatHHMM(slot.startMinute)} to {formatHHMM(slot.endMinute)}
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] font-bold text-[var(--ink)]">
                          {subject?.name}
                        </span>
                        <span className="block font-mono text-[11px] font-semibold text-[var(--ink-2)]">
                          {subject?.code}
                          {slot.room ? ` · ${slot.room}` : ''}
                        </span>
                      </button>
                    </li>
                  );
                })}
                <li className="mt-auto">
                  <button
                    type="button"
                    onClick={() => setEditing({ slot: null, weekday: d.value })}
                    className="flex h-11 w-full items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-[var(--line-2)] text-[12.5px] font-bold text-[var(--ink-2)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                  >
                    <Plus size={14} strokeWidth={2.4} aria-hidden />
                    <span>
                      Add class<span className="sr-only"> on {d.long}</span>
                    </span>
                  </button>
                </li>
              </ul>
            </section>
          );
        })}
      </div>

      {!days.some((d) => d.value > 5) && (
        <div className="mt-4">
          <ActionButton tone="quiet" onClick={() => setEditing({ slot: null, weekday: 6 })}>
            <Plus size={16} strokeWidth={2.4} aria-hidden />
            Saturday class
          </ActionButton>
        </div>
      )}

      {editing && (
        <SlotDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          subjects={subjects}
          slot={editing.slot}
          defaultWeekday={editing.weekday}
        />
      )}
    </>
  );
}
