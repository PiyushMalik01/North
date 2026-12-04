'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { describe, perchRequest } from '@/components/perch/api';
import { BTN_SOLID, ErrorLine } from '@/components/perch/parts';
import { Field, FIELD } from './forms';
import type { Entry } from './challengeTypes';

const STATUS = { SUBMITTED: 'Waiting for judging', ACCEPTED: 'Accepted', REJECTED: 'Not accepted' } as const;

/** Enter, or replace your entry while the challenge is open. */
export function EntryForm({ slug, mine, onSaved }: { slug: string; mine: Entry | null; onSaved: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const running = useRef(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (running.current) return;
    const f = new FormData(e.currentTarget);
    const pick = (k: string) => String(f.get(k) ?? '').trim() || undefined;
    running.current = true;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await perchRequest(`/api/challenges/${encodeURIComponent(slug)}/submission`, {
        method: 'POST',
        body: { repoUrl: pick('repoUrl'), demoUrl: pick('demoUrl'), note: pick('note') },
      });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(describe(err, 'send your entry'));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <Panel tone="white" radius={24}>
      <PanelTitle className="text-[var(--ink)]">{mine ? 'Your entry' : 'Enter this challenge'}</PanelTitle>
      <p className="mt-1 text-[12.5px] text-[var(--ink-2)]">
        {mine ? `${STATUS[mine.status]}. You can replace it until the challenge closes.` : 'Add a link to your repository, a live demo, or both.'}
      </p>
      <form onSubmit={(e) => void submit(e)} className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Repository link"><input type="url" name="repoUrl" defaultValue={mine?.repoUrl ?? ''} maxLength={500} placeholder="https://" className={FIELD} /></Field>
        <Field label="Demo link"><input type="url" name="demoUrl" defaultValue={mine?.demoUrl ?? ''} maxLength={500} placeholder="https://" className={FIELD} /></Field>
        <Field label="Note (optional)" className="sm:col-span-2"><textarea name="note" defaultValue={mine?.note ?? ''} maxLength={1000} rows={3} className={FIELD} /></Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <button type="submit" disabled={busy} className={BTN_SOLID}>{busy ? 'Sending...' : mine ? 'Replace my entry' : 'Send my entry'}</button>
          {saved && <span role="status" className="text-[12.5px] font-semibold text-[var(--ink-2)]">Entry saved.</span>}
        </div>
        <div className="sm:col-span-2"><ErrorLine text={error} /></div>
      </form>
    </Panel>
  );
}
