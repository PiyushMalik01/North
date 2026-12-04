'use client';

import { useEffect, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { Chip } from '@/components/app/ui/Chip';
import { Panel } from '@/components/app/ui/Panel';
import { ConfirmDialog, type Confirm } from '@/components/perch/ConfirmDialog';
import { describe, perchRequest, useLoad } from '@/components/perch/api';
import { BTN_QUIET, ErrorLine, LoadFailed, Skeleton } from '@/components/perch/parts';
import BroadcastComposer from './BroadcastComposer';
import { useAction, type CollegeRole } from './shared';

interface Item {
  id: string;
  kind: 'ANNOUNCEMENT' | 'RESEARCH_HELP';
  title: string;
  body: string;
  remindAt: string | null;
  createdAt: string;
  authorId: string | null;
  authorName: string | null;
  /** Shown to admins, and to a teacher on their own posts. */
  receipt: { sent: number; read: number } | null;
}
interface Page {
  items: Item[];
  nextCursor: string | null;
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** What the college has broadcast, newest first, and the form for those allowed to post. */
export default function BroadcastsPanel({ slug, role }: { slug: string; role: CollegeRole }) {
  const me = useSession().data?.user?.id;
  const [k, setK] = useState(0);
  const base = `/api/colleges/${slug}/broadcasts`;
  const first = useLoad<Page>(`${base}?k=${k}`);
  const [more, setMore] = useState<{ k: number; items: Item[]; cursor: string | null } | null>(null);
  const [moreBusy, setMoreBusy] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const ctl = useRef<AbortController | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const del = useAction();

  // Any change reloads the first page and drops pages loaded before it, even one still on its way.
  const refresh = () => {
    ctl.current?.abort();
    setMoreBusy(false);
    setMoreError(null);
    setMore(null);
    setK((n) => n + 1);
  };

  const extra = more?.k === k ? more : null;
  const items = [...(first.data?.items ?? []), ...(extra?.items ?? [])];
  const cursor = extra ? extra.cursor : (first.data?.nextCursor ?? null);

  const loadMore = async () => {
    if (!cursor || moreBusy) return;
    const mine = new AbortController();
    ctl.current = mine;
    const at = k;
    setMoreBusy(true);
    setMoreError(null);
    try {
      const res = await perchRequest<Page>(`${base}?cursor=${encodeURIComponent(cursor)}`, { signal: mine.signal });
      if (mine.signal.aborted) return;
      setMore((prev) => ({ k: at, items: [...(prev?.k === at ? prev.items : []), ...res.items], cursor: res.nextCursor }));
    } catch (e) {
      if (!mine.signal.aborted) setMoreError(describe(e, 'load more'));
    } finally {
      if (!mine.signal.aborted) setMoreBusy(false);
    }
  };

  // Seeing a broadcast here counts as reading it, for the author's read receipt.
  const seen = useRef(new Set<string>());
  const shownIds = items.map((b) => b.id).join(',');
  useEffect(() => {
    const fresh = shownIds.split(',').filter((id) => id && !seen.current.has(id));
    if (fresh.length === 0) return;
    fresh.forEach((id) => seen.current.add(id));
    void fetch(`${base}/read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: fresh.slice(0, 40) }),
    }).catch(() => undefined);
  }, [shownIds, base]);

  const canPost = role === 'COLLEGE_ADMIN' || role === 'TEACHER';
  const remove = async (id: string) => {
    const ok = await del.run('delete this post', `${base}/${id}`, 'DELETE');
    refresh();
    if (ok) heading.current?.focus();
  };

  return (
    <Panel as="section" className="min-w-0">
      <h2 ref={heading} tabIndex={-1} className="text-[15px] font-bold tracking-[-0.01em] outline-none">Broadcasts</h2>
      {canPost && <BroadcastComposer slug={slug} role={role} onPosted={refresh} focusAfter={heading} />}
      <div className="mt-3">
        {first.loading && <Skeleton rows={2} />}
        {first.error && !first.data && <LoadFailed text={describe(first.error, 'load the broadcasts')} onRetry={first.reload} />}
        {first.data && items.length === 0 && <p className="text-[13px] text-[var(--ink-2)]">Nothing has been posted yet.</p>}
        {items.length > 0 && (
          <ul aria-label="Broadcasts" className="flex flex-col divide-y divide-[var(--line)]">
            {items.map((b) => (
              <li key={b.id} className="flex flex-col gap-1.5 py-3">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-2)]">
                  <Chip variant={b.kind === 'ANNOUNCEMENT' ? 'solid' : 'quiet'} hue="gold">
                    {b.kind === 'ANNOUNCEMENT' ? 'Announcement' : 'Research help'}
                  </Chip>
                  <span className="min-w-0 break-words">{b.authorName ?? 'A former member'}</span>
                  <span>{when(b.createdAt)}</span>
                </div>
                <p className="break-words text-[14px] font-semibold">{b.title}</p>
                <p className="whitespace-pre-wrap break-words text-[13px] leading-[1.55]">{b.body}</p>
                {b.remindAt && <p className="text-[12px] text-[var(--ink-2)]">Reminder: {when(b.remindAt)}</p>}
                {b.receipt && (
                  <p className="text-[12px] text-[var(--ink-2)]">
                    {b.receipt.sent === 0
                      ? 'Not delivered to anyone yet'
                      : `Read by ${b.receipt.read} of ${b.receipt.sent} (${Math.round((b.receipt.read / b.receipt.sent) * 100)}%)`}
                  </p>
                )}
                {(role === 'COLLEGE_ADMIN' || b.authorId === me) && (
                  <div>
                    <button
                      type="button"
                      className={BTN_QUIET}
                      disabled={del.busy}
                      aria-label={`Delete ${b.title}`}
                      onClick={() =>
                        setConfirm({
                          title: 'Delete this post?',
                          body: 'It disappears from this list. Messages already sent stay in members’ inboxes.',
                          label: 'Delete',
                          run: () => remove(b.id),
                        })
                      }
                    >
                      Delete
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {cursor && (
          <div className="mt-2">
            <button type="button" className={BTN_QUIET} disabled={moreBusy} onClick={() => void loadMore()}>
              Load more
            </button>
          </div>
        )}
      </div>
      <ErrorLine text={moreError ?? del.error} />
      <ConfirmDialog confirm={confirm} busy={del.busy} onClose={() => setConfirm(null)} fallback={heading} />
    </Panel>
  );
}
