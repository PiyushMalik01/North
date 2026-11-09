'use client';

import { useState } from 'react';
import { useAcademicsMutation } from '@/lib/academics/hooks';
import {
  TASK_KIND_LABEL,
  type SubjectDTO,
  type TaskDTO,
  type TaskKind,
} from '@/lib/academics/types';
import { ChartDialog, FormActions, SelectField, TextAreaField, TextField, messageOf } from '@/components/app/ui/form';

/** ISO instant -> the value a datetime-local input expects, in local time. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaultDue(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(9, 0, 0, 0);
  return toLocalInput(d.toISOString());
}

interface Draft {
  kind: TaskKind;
  title: string;
  subjectId: string;
  dueAt: string;
  notes: string;
}

/** Add or edit an exam, assignment, quiz or project deadline. */
export function TaskDialog({
  open,
  onOpenChange,
  subjects,
  task,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjects: SubjectDTO[];
  task: TaskDTO | null;
}) {
  const [draft, setDraft] = useState<Draft>(() => ({
    kind: task?.kind ?? 'EXAM',
    title: task?.title ?? '',
    subjectId: task?.subjectId ?? '',
    dueAt: task ? toLocalInput(task.dueAt) : defaultDue(),
    notes: task?.notes ?? '',
  }));
  const set =
    (key: keyof Draft) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setDraft((d) => ({ ...d, [key]: e.target.value }));

  const save = useAcademicsMutation((d: Draft) => {
    const body = {
      kind: d.kind,
      title: d.title,
      subjectId: d.subjectId || null,
      // The input is local wall-clock time; send the instant it means.
      dueAt: new Date(d.dueAt).toISOString(),
      notes: d.notes.trim() || null,
    };
    return task
      ? { url: `/api/academics/tasks/${task.id}`, method: 'PATCH', body }
      : { url: '/api/academics/tasks', method: 'POST', body };
  });
  const remove = useAcademicsMutation((id: string) => ({
    url: `/api/academics/tasks/${id}`,
    method: 'DELETE',
  }));

  const close = () => onOpenChange(false);
  const error = save.error ?? remove.error;

  return (
    <ChartDialog
      open={open}
      onOpenChange={onOpenChange}
      title={task ? 'Edit deadline' : 'Add a deadline'}
      description="Exams, assignments, quizzes and project submissions. The next ones show on your dashboard with a countdown."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(draft, { onSuccess: close });
        }}
        className="space-y-6"
      >
        <div className="grid gap-5 sm:grid-cols-[1fr_2fr]">
          <SelectField label="Type" value={draft.kind} onChange={set('kind')}>
            {(Object.keys(TASK_KIND_LABEL) as TaskKind[]).map((k) => (
              <option key={k} value={k}>
                {TASK_KIND_LABEL[k]}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Title"
            value={draft.title}
            onChange={set('title')}
            placeholder="Mid-semester exam"
            required
            maxLength={140}
            autoFocus
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Subject" value={draft.subjectId} onChange={set('subjectId')}>
            <option value="">Not tied to a subject</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Due"
            type="datetime-local"
            value={draft.dueAt}
            onChange={set('dueAt')}
            required
          />
        </div>
        <TextAreaField
          label="Notes"
          value={draft.notes}
          onChange={set('notes')}
          placeholder="Units 1 to 3, closed book, bring a calculator"
          maxLength={1000}
        />
        <FormActions
          onCancel={close}
          submitLabel={task ? 'Save deadline' : 'Add deadline'}
          pending={save.isPending || remove.isPending}
          error={error ? messageOf(error) : null}
          onDelete={task ? () => remove.mutate(task.id, { onSuccess: close }) : undefined}
        />
      </form>
    </ChartDialog>
  );
}
