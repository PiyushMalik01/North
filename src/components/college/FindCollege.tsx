'use client';

import { useEffect, useRef, useState } from 'react';
import { Panel } from '@/components/app/ui/Panel';
import { describe, useLoad } from '@/components/perch/api';
import { BTN_SOLID, ErrorLine, LoadFailed, Skeleton } from '@/components/perch/parts';
import { INPUT, useAction } from './shared';

interface Found {
  id: string;
  slug: string;
  name: string;
  city: string | null;
  domains: string[];
  memberCount: number;
}

/** Search the approved colleges and ask to join one. */
export default function FindCollege({
  onJoined,
  onSettled,
  focusHeading,
}: {
  onJoined: (name: string, status: string) => void;
  /** After every join attempt, so a 409 shows the membership the server already has. */
  onSettled: () => void;
  focusHeading: boolean;
}) {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  const list = useLoad<{ items: Found[]; nextCursor: string | null }>(`/api/colleges?q=${encodeURIComponent(q)}`);
  const join = useAction(onSettled);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusHeading) heading.current?.focus();
  }, [focusHeading]);
  const waiting = text.trim() !== q || list.loading;

  const go = async (c: Found) => {
    const res = await join.run<{ status: string }>('join this college', `/api/colleges/${c.slug}/membership`, 'POST');
    if (res) onJoined(c.name, res.status);
  };

  return (
    <Panel as="section" className="flex min-w-0 flex-col gap-3">
      <h2 ref={heading} tabIndex={-1} className="text-[15px] font-bold tracking-[-0.01em] outline-none">Join your college</h2>
      <p className="text-[13px] leading-[1.55] text-[var(--ink-2)]">
        A Google sign-in on your college email verifies you at once; otherwise a college admin approves.
      </p>
      <div>
        <label htmlFor="college-find" className="text-[13px] font-semibold text-[var(--ink)]">
          Find a college
        </label>
        <input
          id="college-find"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search by name"
          autoComplete="off"
          className={`${INPUT} mt-1.5 !rounded-full !px-4`}
        />
      </div>
      <div aria-live="polite">
        {waiting && !list.error && <Skeleton rows={2} />}
        {list.error && !list.data && <LoadFailed text={describe(list.error, 'load the colleges')} onRetry={list.reload} />}
        {!waiting && list.data && list.data.items.length === 0 && (
          <p className="text-[13px] text-[var(--ink-2)]">
            {q ? `No approved college matches "${q}".` : 'No college is approved yet.'} You can request yours below.
          </p>
        )}
        {!waiting && list.data && list.data.items.length > 0 && (
          <ul aria-label="Colleges" className="flex flex-col gap-1">
            {list.data.items.map((c) => (
              <li key={c.id} className="flex min-h-12 flex-wrap items-center gap-x-3 gap-y-1.5 py-1">
                <div className="min-w-[10rem] flex-1">
                  <p className="break-words text-[14px] font-semibold text-[var(--ink)]">{c.name}</p>
                  <p className="break-words text-[12px] text-[var(--ink-2)]">
                    {[c.city, `${c.memberCount} ${c.memberCount === 1 ? 'member' : 'members'}`, c.domains.join(', ')]
                      .filter(Boolean)
                      .join(' - ')}
                  </p>
                </div>
                <button
                  type="button"
                  className={BTN_SOLID}
                  disabled={join.busy}
                  aria-label={`Join ${c.name}`}
                  onClick={() => void go(c)}
                >
                  Join
                </button>
              </li>
            ))}
          </ul>
        )}
        {list.data?.nextCursor && !waiting && (
          <p className="mt-2 text-[12px] text-[var(--ink-2)]">Showing the first 50. Search by name to narrow it down.</p>
        )}
      </div>
      <ErrorLine text={join.error} />
    </Panel>
  );
}
