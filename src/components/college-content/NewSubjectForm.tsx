'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MAX_TREE_SLUG } from '@/lib/skills/college-schemas';
import { ROUTES } from '@/constants';
import { createTreeBody, slugLengthProblem, slugRemaining, storedSlug } from '@/lib/college-content/logic';
import { Field, btnPrimary, btnQuiet, inputCls } from './ui';

type Create = (body: unknown) => Promise<{ id: string } | null>;

/** Name, short slug (with the slug the server will store), description, category. */
export function NewSubjectForm({ collegeSlug, busy, create, onCancel }: { collegeSlug: string; busy: boolean; create: Create; onCancel: () => void }) {
  const router = useRouter();
  const [v, setV] = useState({ name: '', slug: '', description: '', category: '' });
  const [problem, setProblem] = useState<string | null>(null);
  const left = slugRemaining(collegeSlug, v.slug, MAX_TREE_SLUG);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((p) => ({ ...p, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const bad = !v.name.trim() ? 'Give the subject a name.'
      : !v.description.trim() ? 'Describe the subject in a sentence.'
      : !v.category.trim() ? 'Give the subject a category, for example Mathematics.'
      : !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.slug.trim()) ? 'The short slug uses lowercase words joined by dashes, for example "maths-1".'
      : slugLengthProblem(collegeSlug, v.slug.trim(), MAX_TREE_SLUG);
    setProblem(bad);
    if (bad) return;
    const tree = await create(createTreeBody(v));
    if (tree) router.push(`${ROUTES.HUDDLE_COLLEGE_CONTENT}/subjects/${tree.id}`);
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate>
      <Field id="ns-name" label="Name"><input id="ns-name" className={inputCls} value={v.name} maxLength={120} onChange={set('name')} /></Field>
      <Field id="ns-category" label="Category"><input id="ns-category" className={inputCls} value={v.category} maxLength={60} onChange={set('category')} /></Field>
      <div className="sm:col-span-2">
        <Field
          id="ns-slug" label="Short slug"
          hint={<>Stored as <code className="break-all font-bold">{storedSlug(collegeSlug, v.slug || '...')}</code>. {left >= 0 ? `${left} characters left.` : `${-left} characters too many.`}</>}
        >
          <input id="ns-slug" aria-describedby="ns-slug-hint" className={inputCls} value={v.slug} onChange={set('slug')} autoCapitalize="none" spellCheck={false} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field id="ns-desc" label="Description"><textarea id="ns-desc" className={inputCls} rows={3} value={v.description} maxLength={600} onChange={set('description')} /></Field>
      </div>
      {problem && <p role="alert" className="text-[13px] font-bold text-[var(--ink)] sm:col-span-2">{problem}</p>}
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" className={btnPrimary} disabled={busy}>{busy ? 'Creating...' : 'Create subject'}</button>
        <button type="button" className={btnQuiet} disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
