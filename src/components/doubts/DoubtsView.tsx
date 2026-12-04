'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { MessageCircleQuestion } from 'lucide-react';
import { Chip } from '@/components/app/ui/Chip';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { Pills } from '@/components/app/ui/Pills';
import { PerchError, describe, perchRequest, useLoad } from '@/components/perch/api';
import { BTN_QUIET, ErrorLine, LoadFailed, Skeleton } from '@/components/perch/parts';
import AskForm from './AskForm';
import type { DoubtItem, DoubtPage } from './types';

const FILTERS = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'mine', label: 'Mine' },
];

/** Doubts of your college, newest first, with a cursor for more. */
export default function DoubtsView() {
  const [filter, setFilter] = useState('open');
  const [more, setMore] = useState<{ filter: string; items: DoubtItem[]; cursor: string | null } | null>(null);
  // One "load more" at a time; changing the filter cancels it, so an old page never appends.
  const ctl = useRef<AbortController | null>(null);
  const [moreBusy, setMoreBusy] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const url = `/api/doubts?filter=${filter}`;
  const first = useLoad<DoubtPage>(url);

  const extra = more?.filter === filter ? more : null;
  const items = [...(first.data?.items ?? []), ...(extra?.items ?? [])];
  const cursor = extra ? extra.cursor : (first.data?.nextCursor ?? null);

  const pick = (f: string) => {
    ctl.current?.abort();
    setMoreBusy(false);
    setMoreError(null);
    setMore(null);
    setFilter(f);
  };
  const loadMore = async () => {
    if (!cursor || moreBusy) return;
    const f = filter;
    const mine = new AbortController();
    ctl.current = mine;
    setMoreBusy(true);
    setMoreError(null);
    try {
      const res = await perchRequest<DoubtPage>(`${url}&cursor=${encodeURIComponent(cursor)}`, { signal: mine.signal });
      if (mine.signal.aborted) return;
      setMore((prev) => ({ filter: f, items: [...(prev?.filter === f ? prev.items : []), ...res.items], cursor: res.nextCursor }));
    } catch (e) {
      if (!mine.signal.aborted) setMoreError(describe(e, 'load more doubts'));
    } finally {
      if (!mine.signal.aborted) setMoreBusy(false);
    }
  };

  const noCollege = first.error instanceof PerchError && first.error.status === 403;

  return (
    <Page>
      <PageHeader zone="huddle" title="Doubts" lead="Ask your college a question, get an answer from a teacher, and mark the one that helped." />
      {noCollege ? (
        <EmptyState
          icon={MessageCircleQuestion}
          hue="pink"
          title="Doubts belong to a college"
          body="Join your college, or wait for its admin to approve you, to ask and read doubts."
          action={{ label: 'Go to your college', href: '/huddle/college' }}
        />
      ) : (
        <div className="grid min-w-0 gap-3.5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Panel as="section" className="flex min-w-0 flex-col gap-3">
            <Pills layoutId="doubt-filter" ariaLabel="Filter doubts" size="sm" options={FILTERS} value={filter} onChange={pick} />
            {first.loading && <Skeleton />}
            {first.error && !first.data && <LoadFailed text={describe(first.error, 'load the doubts')} onRetry={first.reload} />}
            {first.data && items.length === 0 && (
              <p className="text-[13px] text-[var(--ink-2)]">
                {filter === 'mine' ? 'You have not asked anything yet.' : `No ${filter} doubts right now.`}
              </p>
            )}
            {items.length > 0 && (
              <ul aria-label="Doubts" className="flex flex-col divide-y divide-[var(--line)]">
                {items.map((d) => (
                  <li key={d.id}>
                    <Link href={`/huddle/doubts/${d.id}`} className="block min-w-0 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]">
                      <p className="break-words text-[14px] font-semibold text-[var(--ink)]">{d.title}</p>
                      <p className="mt-0.5 line-clamp-2 break-words text-[13px] text-[var(--ink-2)]">{d.excerpt}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-2)]">
                        <Chip variant={d.resolvedAt ? 'solid' : 'quiet'} hue="green">{d.resolvedAt ? 'Resolved' : 'Open'}</Chip>
                        <span>{d.answerCount} {d.answerCount === 1 ? 'answer' : 'answers'}</span>
                        <span className="min-w-0 truncate">by {d.asker.name ?? '(no name)'}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {cursor && (
              <div>
                <button type="button" className={BTN_QUIET} disabled={moreBusy} onClick={() => void loadMore()}>
                  Load more
                </button>
              </div>
            )}
            <ErrorLine text={moreError} />
          </Panel>
          <AskForm />
        </div>
      )}
    </Page>
  );
}
