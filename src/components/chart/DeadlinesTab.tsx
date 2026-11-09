'use client';

import { useState } from 'react';
import { Check, ClipboardList, Pencil, Plus } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Section } from '@/components/app/ui/Page';
import { useAcademicsMutation } from '@/lib/academics/hooks';
import { daysUntil, relativeDue } from '@/lib/academics/time';
import {
  TASK_KIND_LABEL,
  type AcademicsSnapshot,
  type SemesterDTO,
  type TaskDTO,
} from '@/lib/academics/types';
import { cn } from '@/lib/utils';
import { ActionButton } from '@/components/app/ui/form';
import { TaskDialog } from './TaskDialog';

const KIND_TINT: Record<TaskDTO['kind'], string> = {
  EXAM: 'bg-[var(--c-salmon)]',
  ASSIGNMENT: 'bg-[var(--c-blue)]',
  QUIZ: 'bg-[var(--c-yellow)]',
  PROJECT: 'bg-[var(--c-purple)]',
};

const dateFmt = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

/** Overdue first (it is the only thing that can still be rescued), then upcoming, then done. */
export function DeadlinesTab({
  data,
  semester,
}: {
  data: AcademicsSnapshot;
  semester: SemesterDTO;
}) {
  const [editing, setEditing] = useState<TaskDTO | 'new' | null>(null);
  const now = new Date();
  const open = data.tasks.filter((t) => !t.doneAt);
  const overdue = open.filter((t) => new Date(t.dueAt) < now);
  const upcoming = open.filter((t) => new Date(t.dueAt) >= now);
  const done = data.tasks
    .filter((t) => t.doneAt)
    .sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? ''))
    .slice(0, 10);
  const subjects = data.subjects.filter((s) => s.semesterId === semester.id);
  const codeOf = new Map(data.subjects.map((s) => [s.id, s.code]));

  const list = (tasks: TaskDTO[]) => (
    <ul className="overflow-hidden rounded-[24px] bg-[var(--panel)] ring-1 ring-[var(--line)]">
      {tasks.map((t) => (
        <TaskRow
          key={t.id}
          task={t}
          code={t.subjectId ? codeOf.get(t.subjectId) : undefined}
          onEdit={() => setEditing(t)}
        />
      ))}
    </ul>
  );

  return (
    <>
      <div className="mb-5">
        <ActionButton onClick={() => setEditing('new')}>
          <Plus size={16} strokeWidth={2.4} aria-hidden />
          Add deadline
        </ActionButton>
      </div>

      {data.tasks.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          hue="salmon"
          title="No exams or assignments yet"
          body="Add your next exam or submission. North counts down to it here and on your dashboard, so nothing sneaks up on you."
        />
      ) : (
        <>
          {overdue.length > 0 && (
            <Section title="Overdue" hint="Past their date and not ticked off.">
              {list(overdue)}
            </Section>
          )}
          <Section title="Coming up" hint="Nearest first.">
            {upcoming.length ? (
              list(upcoming)
            ) : (
              <p className="rounded-[20px] bg-[var(--panel-2)] px-5 py-4 text-[13px] font-semibold text-[var(--ink-2)]">
                Nothing due. Add the next one as soon as it is announced.
              </p>
            )}
          </Section>
          {done.length > 0 && (
            <Section title="Done" hint="Your ten most recently finished.">
              {list(done)}
            </Section>
          )}
        </>
      )}

      {editing && (
        <TaskDialog
          open
          onOpenChange={(o) => !o && setEditing(null)}
          subjects={subjects}
          task={editing === 'new' ? null : editing}
        />
      )}
    </>
  );
}

function TaskRow({ task: t, code, onEdit }: { task: TaskDTO; code?: string; onEdit: () => void }) {
  const toggle = useAcademicsMutation((done: boolean) => ({
    url: `/api/academics/tasks/${t.id}`,
    method: 'PATCH',
    body: { done },
  }));
  const due = new Date(t.dueAt);
  const isDone = !!t.doneAt;
  const days = daysUntil(due);
  const urgent = !isDone && days <= 2;

  return (
    <li className="flex items-center gap-3 border-t border-[var(--line)] px-3 py-2.5 first:border-t-0 sm:px-4">
      <button
        type="button"
        role="checkbox"
        aria-checked={isDone}
        aria-label={isDone ? `Mark ${t.title} as not done` : `Mark ${t.title} as done`}
        disabled={toggle.isPending}
        onClick={() => toggle.mutate(!isDone)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] disabled:opacity-50"
      >
        <span
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors',
            isDone
              ? 'border-[var(--ink)] bg-[var(--ink)] text-white'
              : 'border-[var(--line-2)] hover:border-[var(--ink)]'
          )}
        >
          {isDone && <Check size={14} strokeWidth={3} aria-hidden />}
        </span>
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'line-clamp-2 text-[14px] font-bold leading-[1.3] text-[var(--ink)]',
            isDone && 'text-[var(--ink-2)] line-through'
          )}
        >
          {t.title}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] font-semibold text-[var(--ink-2)]">
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[10.5px] font-bold text-[var(--ink)]',
              KIND_TINT[t.kind]
            )}
          >
            {TASK_KIND_LABEL[t.kind]}
          </span>
          {code && <span className="font-mono">{code}</span>}
          <time dateTime={t.dueAt}>{dateFmt.format(due)}</time>
        </p>
      </div>

      {!isDone && (
        <span
          className={cn(
            'hidden shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold tabular-nums sm:inline',
            urgent
              ? 'bg-[var(--danger-wash)] text-[var(--danger)]'
              : 'bg-[var(--panel-2)] text-[var(--ink)]'
          )}
        >
          {relativeDue(due)}
        </span>
      )}

      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${t.title}`}
        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--ink-2)] transition-colors hover:bg-[var(--panel-2)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
      >
        <Pencil size={16} strokeWidth={2} aria-hidden />
      </button>
    </li>
  );
}
