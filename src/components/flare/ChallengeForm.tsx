'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { describe, perchRequest } from '@/components/perch/api';
import { BTN_QUIET, BTN_SOLID, ErrorLine } from '@/components/perch/parts';
import { Field, FIELD } from './forms';

interface Props {
  admin: boolean;
  /** A college admin posts for their own college. */
  collegeSlug: string | null;
  onPosted: () => void;
  onClose: () => void;
}

const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim() || undefined;
const iso = (f: FormData, k: string) => {
  const v = String(f.get(k) ?? '');
  return v ? new Date(v).toISOString() : undefined;
};

export function ChallengeForm({ admin, collegeSlug, onPosted, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (running.current) return;
    const f = new FormData(e.currentTarget);
    const body = {
      title: text(f, 'title'),
      brief: text(f, 'brief'),
      sponsor: text(f, 'sponsor'),
      prize: text(f, 'prize'),
      opensAt: iso(f, 'opensAt'),
      closesAt: iso(f, 'closesAt'),
      collegeSlug: admin ? text(f, 'collegeSlug') : (collegeSlug ?? undefined),
    };
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await perchRequest('/api/challenges', { method: 'POST', body });
      onPosted();
      onClose();
    } catch (err) {
      setError(describe(err, 'post the challenge'));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <Panel tone="white" radius={24} className="mb-5">
      <PanelTitle className="text-[var(--ink)]">Post a challenge</PanelTitle>
      <form onSubmit={(e) => void submit(e)} className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Title" className="sm:col-span-2"><input name="title" required maxLength={120} className={FIELD} /></Field>
        <Field label="Brief" hint="What to build and how it will be judged." className="sm:col-span-2">
          <textarea name="brief" required maxLength={5000} rows={5} className={FIELD} />
        </Field>
        <Field label="Sponsor (optional)"><input name="sponsor" maxLength={120} className={FIELD} /></Field>
        <Field label="Prize (optional)" hint="Text only. North pays nothing."><input name="prize" maxLength={200} className={FIELD} /></Field>
        <Field label="Opens (blank for now)"><input type="datetime-local" name="opensAt" className={FIELD} /></Field>
        <Field label="Closes"><input type="datetime-local" name="closesAt" required className={FIELD} /></Field>
        {admin ? (
          <Field label="College slug (blank for everyone on North)" className="sm:col-span-2"><input name="collegeSlug" className={FIELD} /></Field>
        ) : (
          <p className="text-[12px] text-[var(--ink-2)] sm:col-span-2">This challenge is for your college only.</p>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="submit" disabled={busy || (!admin && !collegeSlug)} className={BTN_SOLID}>{busy ? 'Posting...' : 'Post challenge'}</button>
          <button type="button" disabled={busy} onClick={onClose} className={BTN_QUIET}>Close</button>
        </div>
        <div className="sm:col-span-2"><ErrorLine text={error} /></div>
      </form>
    </Panel>
  );
}
