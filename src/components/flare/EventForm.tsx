'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { describe, perchRequest } from '@/components/perch/api';
import { BTN_QUIET, BTN_SOLID, ErrorLine } from '@/components/perch/parts';
import { Field, FIELD } from './forms';
import { EVENT_KINDS, type Audience } from './types';

interface Props {
  admin: boolean;
  collegeName: string | null;
  onCreated: () => void;
  onClose: () => void;
}

const iso = (local: string) => (local ? new Date(local).toISOString() : null);
const text = (f: FormData, k: string) => String(f.get(k) ?? '').trim() || null;

/**
 * Host an event. A platform admin may choose any college by its slug; a college admin hosts for
 * their own college or for everyone. Community events are made from the community, not here.
 */
export function EventForm({ admin, collegeName, onCreated, onClose }: Props) {
  const [audience, setAudience] = useState<Audience>('PUBLIC');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (running.current) return;
    const f = new FormData(e.currentTarget);
    const capacity = text(f, 'capacity');
    const body = {
      audience,
      kind: f.get('kind'),
      title: text(f, 'title') ?? '',
      host: text(f, 'host') ?? '',
      blurb: text(f, 'blurb') ?? '',
      tags: (text(f, 'tags') ?? '').split(',').map((t) => t.trim()).filter(Boolean),
      startsAt: iso(String(f.get('startsAt') ?? '')),
      endsAt: iso(String(f.get('endsAt') ?? '')),
      location: text(f, 'location'),
      url: text(f, 'url'),
      capacity: capacity ? Number(capacity) : null,
      prize: text(f, 'prize'),
      ...(admin && audience === 'COLLEGE' ? { collegeSlug: text(f, 'collegeSlug') ?? '' } : {}),
      ...(admin && f.get('featured') ? { featured: true } : {}),
    };
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await perchRequest('/api/events', { method: 'POST', body });
      onCreated();
      onClose();
    } catch (err) {
      setError(describe(err, 'create the event'));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return (
    <Panel tone="white" radius={24} className="mb-5">
      <PanelTitle className="text-[var(--ink)]">Host an event</PanelTitle>
      <form onSubmit={(e) => void submit(e)} className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label="Title"><input name="title" required minLength={3} maxLength={120} className={FIELD} /></Field>
        <Field label="Run by"><input name="host" required minLength={2} maxLength={120} className={FIELD} /></Field>
        <Field label="Kind">
          <select name="kind" className={FIELD} defaultValue="WORKSHOP">
            {EVENT_KINDS.map((k) => (
              <option key={k} value={k}>{k.charAt(0) + k.slice(1).toLowerCase()}</option>
            ))}
          </select>
        </Field>
        <Field label="Who can see and join it">
          <select value={audience} onChange={(e) => setAudience(e.target.value as Audience)} className={FIELD}>
            <option value="PUBLIC">Everyone on North</option>
            <option value="COLLEGE">{collegeName && !admin ? `Only ${collegeName}` : 'Only one college'}</option>
          </select>
        </Field>
        {admin && audience === 'COLLEGE' && (
          <Field label="College slug" hint="The college's short name in its address, for example iit-delhi."><input name="collegeSlug" required className={FIELD} /></Field>
        )}
        <Field label="What it is" className="sm:col-span-2">
          <textarea name="blurb" required minLength={10} maxLength={1000} rows={3} className={FIELD} />
        </Field>
        <Field label="Starts"><input type="datetime-local" name="startsAt" required className={FIELD} /></Field>
        <Field label="Ends (optional)"><input type="datetime-local" name="endsAt" className={FIELD} /></Field>
        <Field label="Where (optional)"><input name="location" maxLength={200} className={FIELD} /></Field>
        <Field label="Link (optional)"><input type="url" name="url" maxLength={500} placeholder="https://" className={FIELD} /></Field>
        <Field label="Places (blank for no limit)"><input type="number" name="capacity" min={1} max={100000} className={FIELD} /></Field>
        <Field label="Prize (optional)"><input name="prize" maxLength={200} className={FIELD} /></Field>
        <Field label="Tags (comma separated)" className="sm:col-span-2"><input name="tags" className={FIELD} /></Field>
        {admin && (
          <label className="flex min-h-10 items-center gap-2 text-[12.5px] font-bold text-[var(--ink)] sm:col-span-2">
            <input type="checkbox" name="featured" className="size-4 accent-[var(--active)]" /> Feature this event at the top
          </label>
        )}
        <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
          <button type="submit" disabled={busy} className={BTN_SOLID}>{busy ? 'Creating...' : 'Create event'}</button>
          <button type="button" disabled={busy} onClick={onClose} className={BTN_QUIET}>Close</button>
        </div>
        <div className="sm:col-span-2"><ErrorLine text={error} /></div>
      </form>
    </Panel>
  );
}
