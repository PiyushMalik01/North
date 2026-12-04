'use client';

import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { setKind, type Kind, type QForm } from '@/lib/papers/form';
import { OptionsEditor } from './OptionsEditor';
import { RubricEditor } from './RubricEditor';
import { selectClass } from './styles';

export interface Topic { id: string; name: string }

/** One question: kind, prompt, marks, topic, then the answer fields for its kind. */
export function QuestionCard({ q, index, count, topics, onChange, onMove, onRemove }: {
  q: QForm; index: number; count: number; topics: Topic[];
  onChange: (q: QForm) => void; onMove: (by: -1 | 1) => void; onRemove: () => void;
}) {
  const id = `q-${q.key}`;
  const known = q.skillId === '' || topics.some((t) => t.id === q.skillId);
  return (
    <li className="space-y-3 rounded-md border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Question {index + 1}</h3>
        <div className="flex gap-1">
          <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={`Move question ${index + 1} up`} disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp /></Button>
          <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={`Move question ${index + 1} down`} disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown /></Button>
          <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={`Remove question ${index + 1}`} onClick={onRemove}><Trash2 /></Button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-kind`}>Kind</Label>
          <select id={`${id}-kind`} className={selectClass} value={q.kind} onChange={(e) => onChange(setKind(q, e.target.value as Kind))}>
            <option value="CHOICE">Choice</option>
            <option value="WRITTEN">Written</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-marks`}>Marks</Label>
          <Input id={`${id}-marks`} inputMode="numeric" value={q.marks} onChange={(e) => onChange({ ...q, marks: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-topic`}>Topic</Label>
          <select id={`${id}-topic`} className={selectClass} value={q.skillId} onChange={(e) => onChange({ ...q, skillId: e.target.value })}>
            <option value="">No topic</option>
            {!known && <option value={q.skillId}>(retired or unknown topic)</option>}
            {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-prompt`}>Question (plain text)</Label>
        <Textarea id={`${id}-prompt`} className="whitespace-pre-wrap" value={q.prompt} maxLength={5000} onChange={(e) => onChange({ ...q, prompt: e.target.value })} />
      </div>
      {q.kind === 'CHOICE' ? (
        <OptionsEditor idBase={id} q={q} onChange={onChange} />
      ) : (
        <RubricEditor idBase={id} values={q.rubric} onChange={(rubric) => onChange({ ...q, rubric })} />
      )}
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-expl`}>{q.kind === 'CHOICE' ? 'Explanation (optional)' : 'Model explanation'}</Label>
        <Textarea id={`${id}-expl`} className="whitespace-pre-wrap" value={q.explanation} maxLength={q.kind === 'CHOICE' ? 5000 : 8000}
          onChange={(e) => onChange({ ...q, explanation: e.target.value })} />
      </div>
    </li>
  );
}
