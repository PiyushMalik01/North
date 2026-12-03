'use client';

import type { LessonOrigin } from '@/lib/skills/types';
import type { AdminLesson } from '@/lib/skills/admin';
import { Input } from '@/components/ui/input';
import { Field, NativeSelect, TextArea } from './fields';
import type { LessonForm } from './lessonForm';

interface LessonExtraFieldsProps {
  form: LessonForm;
  set: <K extends keyof LessonForm>(key: K, value: LessonForm[K]) => void;
}

/** Who wrote the lesson, whether students see it, and its explain-it prompt. */
export function LessonExtraFields({ form, set }: LessonExtraFieldsProps) {
  return (
    <>
      <div className="grid gap-3 min-[400px]:grid-cols-2">
        <Field id="l-origin" label="Origin">
          <NativeSelect
            id="l-origin"
            value={form.origin}
            onChange={(e) => set('origin', e.target.value as LessonOrigin)}
          >
            <option value="CURATED">Curated link</option>
            <option value="NORTH">Written by North</option>
            <option value="AI">AI generated</option>
          </NativeSelect>
        </Field>
        <Field id="l-status" label="Status" hint="A draft is hidden from every student.">
          <NativeSelect
            id="l-status"
            value={form.status}
            onChange={(e) => set('status', e.target.value as AdminLesson['status'])}
          >
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </NativeSelect>
        </Field>
      </div>
      <Field id="l-explain" label="Explain-it prompt" hint="Optional, up to 300 characters.">
        <Input
          id="l-explain"
          maxLength={300}
          value={form.explainPrompt}
          onChange={(e) => set('explainPrompt', e.target.value)}
        />
      </Field>
      <Field id="l-answer" label="Model answer" hint="Optional, up to 300 characters.">
        <Input
          id="l-answer"
          maxLength={300}
          value={form.modelAnswer}
          onChange={(e) => set('modelAnswer', e.target.value)}
        />
      </Field>
      <Field
        id="l-rubric"
        label="Marking points"
        hint="Optional. One per line, up to 4 of 200 characters. The AI marks the first answer against these; empty uses the model answer."
      >
        <TextArea
          id="l-rubric"
          rows={3}
          value={form.explainRubric}
          onChange={(e) => set('explainRubric', e.target.value)}
        />
      </Field>
    </>
  );
}
