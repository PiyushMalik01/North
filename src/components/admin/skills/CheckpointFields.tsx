'use client';

import { Input } from '@/components/ui/input';
import { Field } from './fields';
import type { LessonForm } from './lessonForm';

interface CheckpointFieldsProps {
  form: LessonForm;
  set: <K extends keyof LessonForm>(key: K, value: LessonForm[K]) => void;
}

/** The lesson's one multiple-choice question. Clear the question to remove it. */
export function CheckpointFields({ form, set }: CheckpointFieldsProps) {
  const active = form.cpPrompt.trim() !== '';
  const setOption = (i: number, value: string) =>
    set('cpOptions', form.cpOptions.map((o, j) => (j === i ? value : o)));

  return (
    <fieldset className="space-y-3 rounded-md border border-border p-3">
      <legend className="px-1 text-sm font-medium">Checkpoint</legend>
      <Field id="l-cp-prompt" label="Question" hint="Optional. Leave empty for no checkpoint. Up to 300 characters.">
        <Input
          id="l-cp-prompt"
          maxLength={300}
          value={form.cpPrompt}
          onChange={(e) => set('cpPrompt', e.target.value)}
        />
      </Field>
      {active && (
        <>
          <div className="space-y-2">
            <p className="text-sm font-medium">Options (mark the right one)</p>
            {form.cpOptions.map((option, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="l-cp-answer"
                  aria-label={`Option ${i + 1} is correct`}
                  checked={form.cpAnswer === i}
                  onChange={() => set('cpAnswer', i)}
                />
                <Input
                  aria-label={`Option ${i + 1}`}
                  maxLength={120}
                  required
                  value={option}
                  onChange={(e) => setOption(i, e.target.value)}
                />
              </div>
            ))}
          </div>
          <Field id="l-cp-explanation" label="Explanation" hint="Shown after answering. Up to 200 characters.">
            <Input
              id="l-cp-explanation"
              maxLength={200}
              value={form.cpExplanation}
              onChange={(e) => set('cpExplanation', e.target.value)}
            />
          </Field>
        </>
      )}
    </fieldset>
  );
}
