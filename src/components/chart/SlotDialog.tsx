'use client';

import { useState } from 'react';
import { useAcademicsMutation } from '@/lib/academics/hooks';
import { WEEKDAYS, formatHHMM } from '@/lib/academics/time';
import type { SlotDTO, SubjectDTO } from '@/lib/academics/types';
import { ChartDialog, FormActions, SelectField, TextField, messageOf } from '@/components/app/ui/form';

interface Draft {
  subjectId: string;
  weekday: string;
  start: string;
  end: string;
  room: string;
}

/** Add or edit one weekly class. */
export function SlotDialog({
  open,
  onOpenChange,
  subjects,
  slot,
  defaultWeekday,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjects: SubjectDTO[];
  slot: SlotDTO | null;
  defaultWeekday?: number;
}) {
  const [draft, setDraft] = useState<Draft>(() => ({
    subjectId: slot?.subjectId ?? subjects[0]?.id ?? '',
    weekday: String(slot?.weekday ?? defaultWeekday ?? 1),
    start: slot ? formatHHMM(slot.startMinute) : '09:00',
    end: slot ? formatHHMM(slot.endMinute) : '10:00',
    room: slot?.room ?? '',
  }));
  const set = (key: keyof Draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDraft((d) => ({ ...d, [key]: e.target.value }));

  const save = useAcademicsMutation((d: Draft) => {
    const body = {
      subjectId: d.subjectId,
      weekday: Number(d.weekday),
      start: d.start,
      end: d.end,
      room: d.room.trim() || null,
    };
    return slot
      ? { url: `/api/academics/slots/${slot.id}`, method: 'PATCH', body }
      : { url: '/api/academics/slots', method: 'POST', body };
  });
  const remove = useAcademicsMutation((id: string) => ({
    url: `/api/academics/slots/${id}`,
    method: 'DELETE',
  }));

  const close = () => onOpenChange(false);
  const endsBeforeStart = draft.start >= draft.end;
  const error = save.error ?? remove.error;

  return (
    <ChartDialog
      open={open}
      onOpenChange={onOpenChange}
      title={slot ? 'Edit class' : 'Add a class'}
      description="One entry per weekly lecture, lab or tutorial. Times use the 24-hour clock your college publishes."
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!endsBeforeStart) save.mutate(draft, { onSuccess: close });
        }}
        className="space-y-6"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Subject" value={draft.subjectId} onChange={set('subjectId')} required>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} · {s.name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Day" value={draft.weekday} onChange={set('weekday')}>
            {WEEKDAYS.map((d) => (
              <option key={d.value} value={d.value}>
                {d.long}
              </option>
            ))}
          </SelectField>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField
            label="Starts"
            type="time"
            value={draft.start}
            onChange={set('start')}
            required
          />
          <TextField
            label="Ends"
            type="time"
            value={draft.end}
            onChange={set('end')}
            required
            error={endsBeforeStart ? 'Ends must be later than starts.' : undefined}
          />
          <TextField
            label="Room"
            value={draft.room}
            onChange={set('room')}
            placeholder="LH-101"
            maxLength={40}
          />
        </div>
        <FormActions
          onCancel={close}
          submitLabel={slot ? 'Save class' : 'Add class'}
          pending={save.isPending || remove.isPending}
          error={error ? messageOf(error) : null}
          onDelete={slot ? () => remove.mutate(slot.id, { onSuccess: close }) : undefined}
        />
      </form>
    </ChartDialog>
  );
}
