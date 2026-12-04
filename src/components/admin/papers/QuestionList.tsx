'use client';

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { LIMITS, addQuestion, moveQuestion, removeQuestion, type PForm } from '@/lib/papers/form';
import { QuestionCard, type Topic } from './QuestionCard';

/** The ordered question list: add, remove, move. Everything is saved with the paper. */
export function QuestionList({ form, topics, onChange }: { form: PForm; topics: Topic[]; onChange: (f: PForm) => void }) {
  return (
    <section aria-labelledby="qs-h" className="space-y-3">
      <h2 id="qs-h" className="text-lg font-semibold">Questions ({form.questions.length})</h2>
      {form.questions.length === 0 && <p className="text-sm text-muted-foreground">No questions yet.</p>}
      <ol className="space-y-3">
        {form.questions.map((q, i) => (
          <QuestionCard key={q.key} q={q} index={i} count={form.questions.length} topics={topics}
            onChange={(next) => onChange({ ...form, questions: form.questions.map((x) => (x.key === q.key ? next : x)) })}
            onMove={(by) => onChange(moveQuestion(form, i, by))} onRemove={() => onChange(removeQuestion(form, i))} />
        ))}
      </ol>
      <Button type="button" variant="outline" disabled={form.questions.length >= LIMITS.questions} onClick={() => onChange(addQuestion(form))}>
        <Plus /> Add question
      </Button>
    </section>
  );
}
