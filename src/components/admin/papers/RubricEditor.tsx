'use client';

import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LIMITS } from '@/lib/papers/form';

/** Rubric points for a written question: short lines, one mark scheme point each. */
export function RubricEditor({ idBase, values, onChange }: { idBase: string; values: string[]; onChange: (v: string[]) => void }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-sm font-medium">Rubric points</legend>
      {values.map((v, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input aria-label={`Rubric point ${i + 1}`} id={`${idBase}-r${i}`} value={v} maxLength={500}
            onChange={(e) => onChange(values.map((x, j) => (j === i ? e.target.value : x)))} />
          <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Remove rubric point ${i + 1}`}
            disabled={values.length <= 1} onClick={() => onChange(values.filter((_, j) => j !== i))}><X /></Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" disabled={values.length >= LIMITS.rubric} onClick={() => onChange([...values, ''])}>
        <Plus /> Add point
      </Button>
    </fieldset>
  );
}
