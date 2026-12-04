'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/constants';
import { DRAFT_DECIDED } from '@/lib/papers/draft-messages';
import { call } from './api';
import { DraftCard, type DraftRow, type Edit } from './DraftCard';
import { errorBox } from './styles';

type Status = 'PENDING' | 'APPROVED' | 'REJECTED';
interface Page { items: DraftRow[]; nextCursor: string | null }
const TABS: [Status, string][] = [['PENDING', 'Pending'], ['APPROVED', 'Approved'], ['REJECTED', 'Rejected']];

/** Review queue for AI-written practice questions. */
export function DraftQueue({ paperId }: { paperId?: string }) {
  const [status, setStatus] = useState<Status>('PENDING');
  const [items, setItems] = useState<DraftRow[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [rowErr, setRowErr] = useState<Record<string, string>>({});
  const req = useRef(0);
  const locks = useRef(new Set<string>());

  const url = useCallback((c?: string | null) => {
    const q = new URLSearchParams({ status });
    if (paperId) q.set('paperId', paperId);
    if (c) q.set('cursor', c);
    return `/api/admin/papers/drafts?${q}`;
  }, [status, paperId]);

  const load = useCallback(async () => {
    const mine = ++req.current;
    setItems(null); setError(null); setCursor(null);
    const r = await call<Page>(url(), 'GET');
    if (mine !== req.current) return;
    if (r.data) { setItems(r.data.items); setCursor(r.data.nextCursor); } else setError(r.message);
  }, [url]);
  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  async function loadMore() {
    if (!cursor || more) return;
    const mine = req.current;
    setMore(true);
    const r = await call<Page>(url(cursor), 'GET');
    if (mine === req.current) {
      if (r.data) {
        const seen = new Set((items ?? []).map((i) => i.id));
        setItems((prev) => [...(prev ?? []), ...r.data!.items.filter((i) => !seen.has(i.id))]);
        setCursor(r.data.nextCursor);
      } else toast.error(r.message);
    }
    setMore(false);
  }

  async function decide(d: DraftRow, action: 'approve' | 'reject', edit?: Edit) {
    if (locks.current.has(d.id)) return;
    locks.current.add(d.id);
    setBusy((b) => new Set(b).add(d.id));
    setRowErr((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== d.id)));
    const r = await call<{ id: string }>(`/api/admin/papers/drafts/${d.id}`, 'PATCH', { action, ...(edit ? { edit } : {}) });
    // A 409 for a retired topic leaves the draft pending, so only the already-decided 409 removes the row.
    const decided = r.status === 409 && r.message === DRAFT_DECIDED;
    const gone = r.ok || r.status === 404 || decided;
    if (gone) setItems((prev) => (status === 'PENDING' ? (prev ?? []).filter((i) => i.id !== d.id) : prev));
    if (r.ok) toast.success(action === 'approve' ? 'Approved' : 'Rejected');
    else if (decided) toast.error(`${r.message}. It has been removed from this list.`);
    else if (r.status === 404) toast.error('That draft no longer exists.');
    else setRowErr((e) => ({ ...e, [d.id]: r.message }));
    locks.current.delete(d.id);
    setBusy((b) => { const n = new Set(b); n.delete(d.id); return n; });
  }

  return (
    <div>
      <AdminHeader title="AI question queue" description="Approving a draft adds the question to the practice bank of its topic. It is never used in a proving test." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {TABS.map(([s, label]) => (
          <Button key={s} variant={status === s ? 'default' : 'outline'} aria-pressed={status === s} onClick={() => setStatus(s)}>{label}</Button>
        ))}
        {paperId && <Link href={ROUTES.ADMIN_PAPER_DRAFTS} className="text-sm underline">Showing one paper. Show all</Link>}
      </div>
      {error && (
        <div role="alert" className={`${errorBox} mb-4 flex flex-wrap items-center gap-3`}>
          {error}<Button size="sm" variant="outline" onClick={() => void load()}>Try again</Button>
        </div>
      )}
      {!items && !error && <div className="h-32 animate-pulse rounded-md bg-muted/40" />}
      {items?.length === 0 && <p className="flex h-32 items-center justify-center text-sm text-muted-foreground">Nothing {status.toLowerCase()} here.</p>}
      <ul className="space-y-3">
        {items?.map((d) => <DraftCard key={d.id} d={d} busy={busy.has(d.id)} error={rowErr[d.id] ?? null} onDecide={(a, e) => void decide(d, a, e)} />)}
      </ul>
      {cursor && <Button className="mt-4" variant="outline" disabled={more} onClick={() => void loadMore()}>{more ? 'Loading...' : 'Load more'}</Button>}
    </div>
  );
}
