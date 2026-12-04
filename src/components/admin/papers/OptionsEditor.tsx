'use client';

import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LIMITS, removeOption, type QForm } from '@/lib/papers/form';

/** Options of a choice question, with one marked correct. */
export function OptionsEditor({ idBase, q, onChange }: { idBase: string; q: QForm; onChange: (q: QForm) => void }) {
  const [min, max] = LIMITS.options;
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">Options (mark the correct one)</legend>
      {q.options.map((o, i) => (
        <div key={i} className="flex items-center gap-2">
          <input type="radio" name={`${idBase}-key`} className="size-5 shrink-0 accent-primary" checked={q.answerIndex === i}
            aria-label={`Option ${i + 1} is correct`} onChange={() => onChange({ ...q, answerIndex: i })} />
          <Input aria-label={`Option ${i + 1}`} value={o} maxLength={500}
            onChange={(e) => onChange({ ...q, options: q.options.map((x, j) => (j === i ? e.target.value : x)) })} />
          <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Remove option ${i + 1}`}
            disabled={q.options.length <= min} onClick={() => onChange(removeOption(q, i))}><X /></Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" disabled={q.options.length >= max}
        onClick={() => onChange({ ...q, options: [...q.options, ''] })}><Plus /> Add option</Button>
    </fieldset>
  );
}
