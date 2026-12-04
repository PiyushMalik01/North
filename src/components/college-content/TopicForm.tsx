'use client';

import { useState } from 'react';
import type { AdminTree } from '@/lib/skills/admin';
import { topicFields, type Difficulty, type TopicForm as Form } from '@/lib/college-content/logic';
import { Field, btnPrimary, btnQuiet, inputCls } from './ui';

/** Name, description, unit, difficulty, hours and syllabus points. XP and the pass mark are the server's. */
export function TopicForm({ idp, initial, units, busy, submitLabel, onSubmit, onCancel }: {
  idp: string; initial: Form; units: AdminTree['branches']; busy: boolean; submitLabel: string;
  onSubmit: (fields: Exclude<ReturnType<typeof topicFields>, string>) => Promise<boolean>; onCancel: () => void;
}) {
  const [f, setF] = useState(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const fields = topicFields(f);
    if (typeof fields === 'string') return setProblem(fields);
    setProblem(null);
    await onSubmit(fields);
  }
  return (
    <form onSubmit={(e) => void submit(e)} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div className="sm:col-span-2"><Field id={`${idp}-name`} label="Name"><input id={`${idp}-name`} className={inputCls} value={f.name} maxLength={160} onChange={set('name')} /></Field></div>
      <div className="sm:col-span-2"><Field id={`${idp}-desc`} label="Description"><textarea id={`${idp}-desc`} className={inputCls} rows={2} value={f.description} maxLength={600} onChange={set('description')} /></Field></div>
      <Field id={`${idp}-unit`} label="Unit">
        <select id={`${idp}-unit`} className={inputCls} value={f.branchId} onChange={set('branchId')}>
          <option value="">No unit</option>
          {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </Field>
      <Field id={`${idp}-diff`} label="Difficulty">
        <select id={`${idp}-diff`} className={inputCls} value={f.difficulty} onChange={(e) => setF((p) => ({ ...p, difficulty: e.target.value as Difficulty }))}>
          <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option>
        </select>
      </Field>
      <Field id={`${idp}-hours`} label="Estimated hours" hint="Between 0.5 and 500."><input id={`${idp}-hours`} aria-describedby={`${idp}-hours-hint`} className={inputCls} inputMode="decimal" value={f.estimatedHours} onChange={set('estimatedHours')} /></Field>
      <Field id={`${idp}-why`} label="Why learn it now (optional)"><input id={`${idp}-why`} className={inputCls} value={f.whyNow} maxLength={600} onChange={set('whyNow')} /></Field>
      <div className="sm:col-span-2">
        <Field id={`${idp}-syl`} label="Syllabus points (optional)" hint="One per line, at most 20.">
          <textarea id={`${idp}-syl`} aria-describedby={`${idp}-syl-hint`} className={inputCls} rows={4} value={f.syllabus} onChange={set('syllabus')} />
        </Field>
      </div>
      {problem && <p role="alert" className="text-[13px] font-bold text-[var(--ink)] sm:col-span-2">{problem}</p>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" className={btnPrimary} disabled={busy}>{busy ? 'Saving...' : submitLabel}</button>
        <button type="button" className={btnQuiet} disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
