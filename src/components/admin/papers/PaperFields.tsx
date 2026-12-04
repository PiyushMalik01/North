'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { PForm, Source } from '@/lib/papers/form';
import type { TreeOption } from './api';
import { ADMIN_PAPERS_CONFIG, type PaperScreenConfig } from './config';
import { selectClass } from './styles';

export interface CreateFields {
  slug: string;
  treeSlug: string;
  trees: TreeOption[];
  onChange: (patch: { slug?: string; treeSlug?: string }) => void;
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** The paper-level fields. Slug and subject exist only while creating. */
export function PaperFields({ form, onChange, create, subject, config = ADMIN_PAPERS_CONFIG }: {
  form: PForm; onChange: (patch: Partial<PForm>) => void; create?: CreateFields; subject?: string; config?: PaperScreenConfig;
}) {
  const exam = config.fixedExam || form.source === 'COLLEGE_EXAM';
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {create ? (
        <>
          <Field id="p-slug" label="Slug" hint={config.slugHint?.(create.slug) ?? 'Lowercase words joined by dashes. It cannot change later.'}>
            <Input id="p-slug" aria-describedby="p-slug-hint" value={create.slug} maxLength={80} onChange={(e) => create.onChange({ slug: e.target.value })} />
          </Field>
          <Field id="p-tree" label="Subject" hint="It cannot change later.">
            <select id="p-tree" className={selectClass} value={create.treeSlug} onChange={(e) => create.onChange({ treeSlug: e.target.value })}>
              <option value="">Choose a subject</option>
              {create.trees.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
            </select>
          </Field>
        </>
      ) : (
        subject && <p className="text-sm text-muted-foreground sm:col-span-2">Subject: <span className="text-foreground">{subject}</span></p>
      )}
      <div className="sm:col-span-2">
        <Field id="p-title" label="Title">
          <Input id="p-title" value={form.title} maxLength={200} onChange={(e) => onChange({ title: e.target.value })} />
        </Field>
      </div>
      {!config.fixedExam && (
        <Field id="p-source" label="Kind of paper">
          <select id="p-source" className={selectClass} value={form.source} onChange={(e) => onChange({ source: e.target.value as Source })}>
            <option value="NORTH_PRACTICE">North practice (written by North)</option>
            <option value="COLLEGE_EXAM">College exam (a real past paper)</option>
          </select>
        </Field>
      )}
      <Field id="p-minutes" label="Minutes">
        <Input id="p-minutes" inputMode="numeric" value={form.minutes} onChange={(e) => onChange({ minutes: e.target.value })} />
      </Field>
      {exam && (
        <>
          <Field id="p-year" label="Exam year (optional)">
            <Input id="p-year" inputMode="numeric" value={form.year} maxLength={4} onChange={(e) => onChange({ year: e.target.value })} />
          </Field>
          <Field id="p-term" label="Term (optional)">
            <Input id="p-term" value={form.term} maxLength={100} onChange={(e) => onChange({ term: e.target.value })} />
          </Field>
        </>
      )}
      <div className="sm:col-span-2">
        <Field id="p-url" label="Link to the original file (optional)" hint="A full https link">
          <Input id="p-url" type="text" inputMode="url" value={form.sourceUrl} maxLength={500} onChange={(e) => onChange({ sourceUrl: e.target.value })} />
        </Field>
      </div>
      {!create && (
        <div className="flex min-h-11 items-center gap-3 sm:col-span-2">
          <Switch id="p-pub" checked={form.published} onCheckedChange={(v) => onChange({ published: v })} aria-label="Published" />
          <Label htmlFor="p-pub">{config.publishedLabel}</Label>
        </div>
      )}
    </div>
  );
}
