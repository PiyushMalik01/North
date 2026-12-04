'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { validateSlug } from '@/lib/papers/draft-form';
import { applySaved, emptyPaper, fromPaper, isDirty, validate, toBody, type PForm, type SavedPaper } from '@/lib/papers/form';
import { call, type PaperRow, type TreeOption } from './api';
import { ADMIN_PAPERS_CONFIG, type PaperScreenConfig } from './config';
import { DeletePaperDialog } from './DeletePaperDialog';
import { DraftPanel } from './DraftPanel';
import { PaperFields } from './PaperFields';
import { QuestionList } from './QuestionList';
import { errorBox } from './styles';
import { useTrees } from './useTrees';

type Paper = Omit<PaperRow, 'questions'> & SavedPaper;

/** The platform admin's editor. */
export function PaperEditor({ id }: { id?: string }) {
  const { trees, error } = useTrees();
  return <PaperEditorView id={id} trees={trees} treeError={error} />;
}

/** A blank form; a college paper is always a college exam. */
const blank = (config: PaperScreenConfig): PForm => (config.fixedExam ? { ...emptyPaper(), source: 'COLLEGE_EXAM' } : emptyPaper());

/** Create (no id) or edit (id) a paper. Mount it with `key` so a route change starts clean. */
export function PaperEditorView({ id, trees, choices, treeError, config = ADMIN_PAPERS_CONFIG }: {
  id?: string; trees: TreeOption[] | null; /** What the create select offers; defaults to `trees`. */ choices?: TreeOption[] | null; treeError: string | null; config?: PaperScreenConfig;
}) {
  const router = useRouter();
  const [form, setForm] = useState<PForm>(() => blank(config));
  const [baseline, setBaseline] = useState<PForm>(() => blank(config));
  const [paper, setPaper] = useState<Paper | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [slug, setSlug] = useState('');
  const [treeSlug, setTreeSlug] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);

  useEffect(() => {
    if (!id) return;
    let live = true;
    void call<{ paper: Paper }>(`${config.base}/${id}`, 'GET').then((r) => {
      if (!live) return;
      if (!r.data) { config.onStatus?.(r.status); return setLoadError(r.message); }
      setPaper(r.data.paper);
      setForm(fromPaper(r.data.paper));
      setBaseline(fromPaper(r.data.paper));
    });
    return () => { live = false; };
  }, [id, config]);

  const dirty = id ? isDirty(form, baseline) : isDirty(form, blank(config)) || slug !== '';
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const topics = useMemo(() => {
    const t = trees?.find((x) => x.slug === (paper?.tree.slug ?? treeSlug));
    return (t?.nodes ?? []).filter((n) => !n.retired);
  }, [trees, paper, treeSlug]);

  async function save() {
    if (lock.current) return;
    const problem = validate(form) ?? (!id && (validateSlug(slug) ?? config.slugProblem?.(slug) ?? (!treeSlug ? 'Choose a subject.' : null)));
    if (problem) return setError(problem);
    lock.current = true;
    setSaving(true); setError(null);
    const sent = form;
    const body = toBody(sent);
    const r = id
      ? await call<{ paper: Paper }>(`${config.base}/${id}`, 'PUT', body)
      : await call<{ paper: Paper }>(config.base, 'POST', { slug, treeSlug, ...body, questions: undefined, published: undefined });
    if (r.data && id) {
      const out = applySaved(form, sent, r.data.paper);
      setForm((cur) => applySaved(cur, sent, r.data!.paper).form);
      setBaseline(out.baseline);
      setPaper(r.data.paper);
      toast.success('Saved');
    } else if (r.data) {
      setBaseline(form); setSlug('');
      router.replace(`${config.listHref}/${r.data.paper.id}`);
    } else {
      setError(r.status === 409 ? `${r.message} Choose another slug.` : r.message);
      config.onStatus?.(r.status);
    }
    setSaving(false);
    lock.current = false;
  }

  if (id && loadError) return <div role="alert" className={errorBox}>{loadError}</div>;
  if (id && !paper) return <div className="h-40 animate-pulse rounded-md bg-muted/40" />;

  const patch = (p: Partial<PForm>) => setForm((f) => ({ ...f, ...p }));
  return (
    <form className="space-y-6" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      {config.header({ title: id ? 'Edit paper' : 'New paper', description: id ? 'One Save stores the paper and its whole question list.' : 'Create the paper first, then add its questions.' })}
      {treeError && <p role="alert" className={errorBox}>Subjects could not be loaded: {treeError}</p>}
      <PaperFields form={form} config={config} onChange={patch} subject={paper?.tree.slug}
        create={id ? undefined : { slug, treeSlug, trees: choices ?? trees ?? [], onChange: (p) => { if (p.slug !== undefined) setSlug(p.slug); if (p.treeSlug !== undefined) setTreeSlug(p.treeSlug); } }} />
      {id && <QuestionList form={form} topics={topics} onChange={setForm} />}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving || (id !== undefined && !dirty)}>{saving ? 'Saving...' : id ? 'Save paper' : 'Create paper'}</Button>
        {dirty && id && <span className="text-sm text-muted-foreground">Unsaved changes</span>}
        {error && <p role="alert" className="min-w-0 break-words text-sm text-destructive">{error}</p>}
      </div>
      {id && paper && (
        <>
          {config.ai && <DraftPanel paperId={id} form={form} dirty={dirty} />}
          <div className="border-t border-border pt-4">
            <DeletePaperDialog id={id} title={paper.title} attempts={paper.attempts} base={config.base} className={config.dialogClass} onStatus={config.onStatus} onDeleted={() => router.push(config.listHref)} />
          </div>
        </>
      )}
    </form>
  );
}
