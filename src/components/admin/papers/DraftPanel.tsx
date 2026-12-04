'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ROUTES } from '@/constants';
import type { PForm } from '@/lib/papers/form';
import { call } from './api';
import { errorBox, selectClass } from './styles';

interface Result {
  stored: number;
  dropped: { ai_failed: number; malformed: number; duplicate: number; no_topic: number; topic_retired: number };
}

const DROPPED: [keyof Result['dropped'], string][] = [
  ['ai_failed', 'where the AI did not answer'],
  ['malformed', 'that were not usable'],
  ['duplicate', 'that repeated an existing question'],
  ['no_topic', 'with no topic'],
  ['topic_retired', 'whose topic is retired'],
];

/** "Draft practice questions with AI" for a saved paper. Drafts wait in the review queue. */
export function DraftPanel({ paperId, form, dirty }: { paperId: string; form: PForm; dirty: boolean }) {
  const eligible = form.questions.filter((q) => q.id && q.skillId);
  const [picked, setPicked] = useState<string[]>([]);
  const [per, setPer] = useState(1);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<{ text: string; ai?: boolean } | null>(null);
  const lock = useRef(false);
  const ids = picked.filter((id) => eligible.some((q) => q.id === id));
  const reason = dirty ? 'Save the paper first.' : eligible.length === 0 ? 'No saved question has a topic yet.' : ids.length === 0 ? 'Choose at least one question.' : null;

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 5 ? [...p, id] : p));

  async function generate() {
    if (lock.current || reason) return;
    lock.current = true;
    setBusy(true); setError(null); setResult(null);
    const r = await call<Result>('/api/admin/papers/drafts', 'POST', { paperId, questionIds: ids, perQuestion: per });
    if (r.data) setResult(r.data);
    else if (r.status === 503) setError({ text: 'AI is not connected.', ai: true });
    else if (r.status === 429) setError({ text: 'Drafting is limited to 2 requests a minute. Wait a minute and try again.' });
    else setError({ text: r.message });
    setBusy(false);
    lock.current = false;
  }

  const dropped = result ? DROPPED.filter(([k]) => result.dropped[k] > 0).map(([k, w]) => `${result.dropped[k]} ${w}`) : [];
  return (
    <section aria-labelledby="ai-h" className="space-y-3 rounded-md border border-border p-4">
      <h2 id="ai-h" className="text-lg font-semibold">Draft practice questions with AI</h2>
      <p className="text-sm text-muted-foreground">Pick up to 5 questions that have a topic. The AI writes new practice questions on the same topic. Nothing goes live until you approve it in the queue.</p>
      {eligible.length > 0 && (
        <fieldset className="space-y-1">
          <legend className="sr-only">Questions to draft from</legend>
          {eligible.map((q) => (
            <label key={q.key} className="flex min-h-11 items-start gap-3 py-1 text-sm">
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" checked={picked.includes(q.id!)}
                disabled={!picked.includes(q.id!) && picked.length >= 5} onChange={() => toggle(q.id!)} />
              <span className="min-w-0 whitespace-pre-wrap break-words">Question {form.questions.indexOf(q) + 1}: {q.prompt.slice(0, 140)}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="ai-per">New questions for each</Label>
          <select id="ai-per" className={`${selectClass} w-24`} value={per} onChange={(e) => setPer(Number(e.target.value))}>
            {[1, 2, 3].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <Button type="button" disabled={busy || reason !== null} onClick={() => void generate()}>{busy ? 'Drafting...' : 'Draft questions'}</Button>
        {reason && <p className="text-sm text-muted-foreground">{reason}</p>}
      </div>
      {error && (
        <p role="alert" className={errorBox}>
          {error.text} {error.ai && <Link href={ROUTES.ADMIN_AI} className="underline">Connect it in AI settings.</Link>}
        </p>
      )}
      {result && (
        <p role="status" className="text-sm">
          {result.stored} {result.stored === 1 ? 'draft was' : 'drafts were'} stored.
          {dropped.length > 0 && ` Dropped: ${dropped.join(', ')}.`}{' '}
          <Link href={`${ROUTES.ADMIN_PAPER_DRAFTS}?paperId=${encodeURIComponent(paperId)}`} className="underline">Review the drafts for this paper</Link>
        </p>
      )}
    </section>
  );
}
