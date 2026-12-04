'use client';

import { useState, type FormEvent } from 'react';
import { BTN_SOLID, ErrorLine } from '@/components/perch/parts';
import { INPUT, useAction, type CollegeRole } from './shared';

const DAY = 24 * 60 * 60 * 1000;
/** `datetime-local` wants local time without a zone: now plus `ms`. */
const local = (ms: number) => {
  const d = new Date(Date.now() + ms - new Date().getTimezoneOffset() * 60_000);
  return d.toISOString().slice(0, 16);
};

/** Post to the college. Admins pick the kind; teachers can only ask for research help. */
export default function BroadcastComposer({
  slug,
  role,
  onPosted,
  focusAfter,
}: {
  slug: string;
  role: CollegeRole;
  onPosted: () => void;
  /** The panel heading, where focus goes once the post is in. */
  focusAfter: React.RefObject<HTMLElement | null>;
}) {
  const admin = role === 'COLLEGE_ADMIN';
  const [kind, setKind] = useState<'ANNOUNCEMENT' | 'RESEARCH_HELP'>(admin ? 'ANNOUNCEMENT' : 'RESEARCH_HELP');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [remind, setRemind] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const post = useAction();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const at = remind ? new Date(remind) : null;
    if (at && (Number.isNaN(at.getTime()) || at.getTime() <= Date.now() || at.getTime() > Date.now() + 60 * DAY)) {
      return setProblem('Pick a reminder time in the next 60 days.');
    }
    setProblem(null);
    const res = await post.run('post this', `/api/colleges/${slug}/broadcasts`, 'POST', {
      kind,
      title: title.trim(),
      body: body.trim(),
      remindAt: at ? at.toISOString() : undefined,
    });
    if (res) {
      setTitle('');
      setBody('');
      setRemind('');
      onPosted();
      focusAfter.current?.focus();
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} aria-label="New broadcast" className="mt-3 flex flex-col gap-3 border-b border-[var(--line)] pb-4">
      <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
        Every verified member of your college gets this in their inbox.
        {!admin && ' Teachers can post research help requests.'}
      </p>
      {admin && (
        <fieldset className="flex flex-wrap gap-x-5 gap-y-1">
          <legend className="mb-1 text-[13px] font-semibold">Kind</legend>
          {(
            [
              ['ANNOUNCEMENT', 'Announcement'],
              ['RESEARCH_HELP', 'Research help'],
            ] as const
          ).map(([value, label]) => (
            <label key={value} className="flex min-h-10 items-center gap-2 text-[13px]">
              <input type="radio" name="broadcast-kind" checked={kind === value} onChange={() => setKind(value)} />
              {label}
            </label>
          ))}
        </fieldset>
      )}
      <label className="text-[13px] font-semibold">
        Title
        <input className={`${INPUT} mt-1.5 font-normal`} value={title} onChange={(e) => setTitle(e.target.value)} required minLength={3} maxLength={140} />
      </label>
      <label className="text-[13px] font-semibold">
        Message
        <textarea className={`${INPUT} mt-1.5 min-h-24 font-normal`} value={body} onChange={(e) => setBody(e.target.value)} required minLength={10} maxLength={2000} />
      </label>
      <label className="text-[13px] font-semibold">
        Remind everyone on (optional)
        <input type="datetime-local" className={`${INPUT} mt-1.5 font-normal`} value={remind} min={local(0)} max={local(60 * DAY)} onChange={(e) => { setRemind(e.target.value); setProblem(null); }} />
      </label>
      <div>
        <button type="submit" className={BTN_SOLID} disabled={post.busy || title.trim().length < 3 || body.trim().length < 10}>
          {post.busy ? 'Posting...' : 'Post'}
        </button>
      </div>
      <ErrorLine text={problem ?? post.error} />
    </form>
  );
}
