'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { ModerationItemCard } from '@/components/admin/ModerationItemCard';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  adminGet,
  adminWrite,
  type ModerationItem,
  type ModerationResponse,
} from '@/lib/admin/client';

type TabValue = 'PENDING' | 'APPROVED' | 'REMOVED';

const fail = (err: unknown) =>
  err instanceof Error ? err.message : 'Could not load the moderation queue.';

/** Backed by the `Report` table. Approve and Remove change the database. */
export default function ModerationQueue() {
  const [data, setData] = useState<ModerationResponse | null>(null);
  const [tab, setTab] = useState<TabValue>('PENDING');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [reloads, setReloads] = useState(0);

  const tabRef = useRef(tab);
  const reloadsRef = useRef(reloads);
  useEffect(() => {
    tabRef.current = tab;
    reloadsRef.current = reloads;
  }, [tab, reloads]);

  // The fetch lives in the effect so no state is written synchronously in its body.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const body = await adminGet<ModerationResponse>(`/api/admin/moderation?status=${tab}`).catch(
        (err: unknown) => {
          if (!cancelled) setError(fail(err));
          return null;
        }
      );
      if (body && !cancelled) {
        setData(body);
        setError(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, reloads]);

  async function loadMore() {
    if (!data?.nextCursor) return;
    const asked = { tab, reloads };
    setLoadingMore(true);
    const body = await adminGet<ModerationResponse>(
      `/api/admin/moderation?status=${tab}&cursor=${encodeURIComponent(data.nextCursor)}`
    ).catch((err: unknown) => {
      setError(fail(err));
      return null;
    });
    setLoadingMore(false);
    // The admin switched tab or resolved something meanwhile: the list moved on.
    if (!body || asked.tab !== tabRef.current || asked.reloads !== reloadsRef.current) return;
    setError(null);
    setData({ ...body, items: [...data.items, ...body.items] });
  }

  async function resolve(item: ModerationItem, action: 'approve' | 'remove' | 'restore') {
    setBusy(item.key);
    const result = await adminWrite<{ ok: true }>('/api/admin/moderation', {
      kind: item.kind,
      targetId: item.targetId,
      action,
    });
    setBusy(null);
    if (!result) return;

    toast.success(
      action === 'remove' ? 'Content removed' : action === 'restore' ? 'Content restored' : 'Kept'
    );
    setReloads((n) => n + 1);
  }

  const counts = data?.counts;

  return (
    <div>
      <AdminHeader title="Moderation" description="Review reported huddle content." />

      <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)}>
        <TabsList className="mb-4">
          <TabsTrigger value="PENDING" className="gap-1.5">
            Pending
            {!!counts?.pending && (
              <Badge variant="destructive" className="h-4 min-w-4 px-1 text-[10px]">
                {counts.pending}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="APPROVED">Kept</TabsTrigger>
          <TabsTrigger value="REMOVED">Removed</TabsTrigger>
        </TabsList>

        {(['PENDING', 'APPROVED', 'REMOVED'] as TabValue[]).map((t) => (
          <TabsContent key={t} value={t} className="space-y-3">
            {error && (
              <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {!data && !error && <div className="h-32 animate-pulse rounded-md bg-muted/40" />}

            {data && data.items.length === 0 && (
              <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
                {t === 'PENDING'
                  ? 'Nothing pending - the queue is clear.'
                  : t === 'APPROVED'
                    ? 'Nothing has been kept yet.'
                    : 'Nothing has been removed yet.'}
              </div>
            )}

            {data?.items.map((item) => (
              <ModerationItemCard
                key={item.key}
                item={item}
                busy={busy === item.key}
                onResolve={(i, action) => void resolve(i, action)}
              />
            ))}

            {data?.nextCursor && (
              <Button
                variant="outline"
                className="w-full"
                disabled={loadingMore}
                onClick={() => void loadMore()}
              >
                {loadingMore ? 'Loading...' : 'Load more'}
              </Button>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
