'use client';

import { useState } from 'react';
import { GRADES } from '@/lib/academics/grades';
import { useAcademicsMutation } from '@/lib/academics/hooks';
import type { SubjectDTO } from '@/lib/academics/types';
import { ChartDialog, FormActions, SelectField, TextField, messageOf } from '@/components/app/ui/form';

interface Draft {
  name: string;
  code: string;
  credits: string;
  grade: string;
  syllabusProgress: string;
}

function draftOf(subject: SubjectDTO | null): Draft {
  return {
    name: subject?.name ?? '',
    code: subject?.code ?? '',
    credits: subject ? String(subject.credits) : '4',
    grade: subject?.grade ?? '',
    syllabusProgress: subject ? String(subject.syllabusProgress) : '0',
  };
}

/** Add a subject to a semester, or edit one. Mounted fresh per open. */
export function SubjectDialog({
  open,
  onOpenChange,
  semesterId,
  semesterNumber,
  subject,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  semesterId: string;
  semesterNumber: number;
  subject: SubjectDTO | null;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftOf(subject));
  const set = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  const save = useAcademicsMutation((d: Draft) => {
    const body = {
      name: d.name,
      code: d.code,
      credits: Number(d.credits),
      grade: d.grade || null,
      syllabusProgress: Math.round(Number(d.syllabusProgress) || 0),
    };
    return subject
      ? { url: `/api/academics/subjects/${subject.id}`, method: 'PATCH', body }
      : { url: '/api/academics/subjects', method: 'POST', body: { ...body, semesterId } };
  });
  const remove = useAcademicsMutation((id: string) => ({
    url: `/api/academics/subjects/${id}`,
    method: 'DELETE',
  }));

  const close = () => onOpenChange(false);
  const pending = save.isPending || remove.isPending;
  const error = save.error ?? remove.error;

  return (
    <ChartDialog
      open={open}
      onOpenChange={onOpenChange}
      title={subject ? `Edit ${subject.name}` : `Add a subject to Sem ${semesterNumber}`}
      description="Use the code on your college timetable, so past papers for it show up here automatically. Leave the grade empty until results are out."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(draft, { onSuccess: close });
        }}
        className="space-y-6"
      >
        <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
          <TextField
            label="Subject name"
            value={draft.name}
            onChange={set('name')}
            placeholder="Data Structures and Algorithms"
            required
            maxLength={120}
            autoFocus
          />
          <TextField
            label="Course code"
            value={draft.code}
            onChange={set('code')}
            placeholder="CS301"
            required
            maxLength={24}
            autoCapitalize="characters"
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField
            label="Credits"
            type="number"
            inputMode="decimal"
            min={0.5}
            max={30}
            step={0.5}
            value={draft.credits}
            onChange={set('credits')}
            required
          />
          <SelectField
            label="Grade"
            value={draft.grade}
            onChange={set('grade')}
            hint="10-point scale"
          >
            <option value="">Not graded yet</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Syllabus covered (%)"
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            step={5}
            value={draft.syllabusProgress}
            onChange={set('syllabusProgress')}
          />
        </div>
        <FormActions
          onCancel={close}
          submitLabel={subject ? 'Save changes' : 'Add subject'}
          pending={pending}
          error={error ? messageOf(error) : null}
          onDelete={subject ? () => remove.mutate(subject.id, { onSuccess: close }) : undefined}
          deleteWarning="Its classes go too. Deadlines stay, unlinked."
        />
      </form>
    </ChartDialog>
  );
}
