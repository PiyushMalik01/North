'use client';

import type { AdminTree } from '@/lib/skills/admin';
import type { SkillDifficulty } from '@/lib/skills/types';
import { Input } from '@/components/ui/input';
import { Field, NativeSelect, TextArea } from './fields';
import type { NodeForm } from './nodeForm';

interface SkillNodeFieldsProps {
  tree: AdminTree;
  form: NodeForm;
  /** True when editing: the slug is part of the skill's address and stays put. */
  editing: boolean;
  set: <K extends keyof NodeForm>(key: K, value: NodeForm[K]) => void;
}

/** The inputs of the skill form, without the dialog around them. */
export function SkillNodeFields({ tree, form, editing, set }: SkillNodeFieldsProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="n-name" label="Name">
          <Input
            id="n-name"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            required
          />
        </Field>
        <Field
          id="n-slug"
          label="Slug"
          hint={editing ? 'Fixed once created.' : 'Lowercase, hyphenated.'}
        >
          <Input
            id="n-slug"
            value={form.slug}
            onChange={(e) => set('slug', e.target.value)}
            disabled={editing}
            required
          />
        </Field>
      </div>

      <Field id="n-description" label="Description">
        <TextArea
          id="n-description"
          value={form.description}
          onChange={(e) => set('description', e.target.value)}
          required
        />
      </Field>
      <Field
        id="n-why"
        label="Why now"
        hint="Optional. One or two sentences on why it matters here."
      >
        <TextArea id="n-why" value={form.whyNow} onChange={(e) => set('whyNow', e.target.value)} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="n-branch" label="Branch">
          <NativeSelect
            id="n-branch"
            value={form.branchId}
            onChange={(e) => set('branchId', e.target.value)}
          >
            <option value="">No branch</option>
            {tree.branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field id="n-difficulty" label="Difficulty">
          <NativeSelect
            id="n-difficulty"
            value={form.difficulty}
            onChange={(e) => set('difficulty', e.target.value as SkillDifficulty)}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </NativeSelect>
        </Field>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Field id="n-hours" label="Hours">
          <Input
            id="n-hours"
            type="number"
            min={0.5}
            step={0.5}
            value={form.estimatedHours}
            onChange={(e) => set('estimatedHours', Number(e.target.value))}
          />
        </Field>
        <Field id="n-xp" label="XP">
          <Input
            id="n-xp"
            type="number"
            min={0}
            step={10}
            value={form.xp}
            onChange={(e) => set('xp', Number(e.target.value))}
          />
        </Field>
        <Field id="n-pass" label="Pass mark %">
          <Input
            id="n-pass"
            type="number"
            min={1}
            max={100}
            value={form.passPercent}
            onChange={(e) => set('passPercent', Number(e.target.value))}
          />
        </Field>
      </div>

      <Field id="n-topics" label="Topics" hint="Comma separated.">
        <Input id="n-topics" value={form.topics} onChange={(e) => set('topics', e.target.value)} />
      </Field>
    </>
  );
}
