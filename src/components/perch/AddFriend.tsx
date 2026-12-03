'use client';

import { useEffect, useState } from 'react';
import { describe, useLoad } from './api';
import { BTN_SOLID, LoadFailed, Who } from './parts';

interface Found {
  id: string;
  name: string;
  college: string | null;
}

/** People search for the friends panel. The server wants three letters or more. */
export default function AddFriend({
  friendIds,
  outgoingIds,
  incomingIds,
  busy,
  onAdd,
}: {
  friendIds: Set<string>;
  outgoingIds: Set<string>;
  incomingIds: Set<string>;
  busy: boolean;
  onAdd: (id: string) => void;
}) {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  const searching = q.length >= 3;
  const { data, error, loading, reload } = useLoad<Found[]>(
    searching ? `/api/huddle/users?q=${encodeURIComponent(q)}` : null
  );
  // Until the search has caught up with the box, the old results are not an answer to what is typed.
  const waiting = text.trim() !== q || loading;

  return (
    <div id="perch-add" className="scroll-mt-4">
      <label htmlFor="perch-find" className="text-[13px] font-semibold text-[var(--ink)]">
        Add a friend
      </label>
      <input
        id="perch-find"
        type="search"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Search by name"
        autoComplete="off"
        className="mt-1.5 h-10 w-full rounded-full border border-[var(--line-2)] bg-[var(--panel)] px-4 text-[14px] text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
      />
      <div className="mt-2" aria-live="polite">
        {text.trim().length > 0 && text.trim().length < 3 && (
          <p className="text-[12.5px] text-[var(--ink-2)]">Type at least 3 letters.</p>
        )}
        {searching && waiting && !error && <p className="text-[12.5px] text-[var(--ink-2)]">Searching...</p>}
        {searching && error && <LoadFailed text={describe(error, 'search')} onRetry={reload} />}
        {searching && !waiting && data?.length === 0 && (
          <p className="text-[12.5px] text-[var(--ink-2)]">Nobody found for &quot;{q}&quot;.</p>
        )}
        {searching && !waiting && !!data?.length && (
          <ul className="flex flex-col gap-1">
            {data.map((p) => (
              <li key={p.id} className="flex min-h-12 items-center gap-3">
                <Who person={{ ...p, avatar: null }} size={32} note={p.college ?? undefined} />
                {friendIds.has(p.id) ? (
                  <span className="text-[12.5px] font-semibold text-[var(--ink-2)]">Friends</span>
                ) : outgoingIds.has(p.id) ? (
                  <span className="text-[12.5px] font-semibold text-[var(--ink-2)]">Requested</span>
                ) : incomingIds.has(p.id) ? (
                  <span className="text-[12.5px] font-semibold text-[var(--ink-2)]">Asked you, see requests</span>
                ) : (
                  <button type="button" disabled={busy} onClick={() => onAdd(p.id)} className={BTN_SOLID} aria-label={`Add ${p.name}`}>
                    Add
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
