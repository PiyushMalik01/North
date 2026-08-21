'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Trash2, Flag, MessageSquare, FileText, Undo2, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';

import { AdminHeader } from '@/components/admin/AdminHeader';
import { Card, CardContent } from '@/components/ui/card';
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

const SEVERE = new Set(['HARASSMENT', 'HATE']);

function ReasonBadge({ reason }: { reason: string }) {
  return (
    <Badge variant={SEVERE.has(reason) ? 'destructive' : 'outline'}>
      {reason.toLowerCase().replace('_', ' ')}
    </Badge>
  );
}

function ItemCard({
  item,
  busy,
  onResolve,
}: {
  item: ModerationItem;
  busy: boolean;
  onResolve: (item: ModerationItem, action: 'approve' | 'remove' | 'restore') => void;
}) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {item.kind === 'post' ? (
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
          ) : (
            <MessageSquare className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
          <span className="font-medium text-foreground">{item.author}</span>
          {item.reasons.map((r) => (
            <ReasonBadge key={r} reason={r} />
          ))}
          <span className="flex items-center gap-1 text-muted-foreground">
            <Flag className="h-3.5 w-3.5" />
            {item.reports}
          </span>
          {item.removed && <Badge variant="destructive">removed</Badge>}
          <time
            dateTime={item.firstReportedAt}
            className="ml-auto text-xs text-muted-foreground"
            title={new Date(item.firstReportedAt).toLocaleString()}
          >
            {new Date(item.firstReportedAt).toLocaleDateString()}
          </time>
        </div>

        <p className="mt-2 line-clamp-3 text-sm italic text-muted-foreground">
          &ldquo;{item.excerpt}&rdquo;
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {item.status === 'PENDING' && !item.removed ? (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => onResolve(item, 'approve')}
                className="gap-1.5"
              >
                <Check className="h-3.5 w-3.5" />
                Keep
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => onResolve(item, 'remove')}
                className="gap-1.5"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
            </>
          ) : item.removed ? (
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onResolve(item, 'restore')}
              className="gap-1.5"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Restore
            </Button>
          ) : (
            <Badge variant="outline" className="border-emerald-600 text-emerald-600">
              kept
            </Badge>
          )}

          {item.postId && (
            <Link
              href={`/huddle/post/${item.postId}`}
              className="ml-auto inline-flex items-center gap-1 text-xs text-muted-foreground transition-opacity hover:opacity-70"
            >
              View in context
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/** Backed by the `Report` table. Approve and Remove change the database. */
export default function ModerationQueue() {
  const [data, setData] = useState<ModerationResponse | null>(null);
  const [tab, setTab] = useState<TabValue>('PENDING');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (status: TabValue) => {
    const body = await adminGet<ModerationResponse>(
      `/api/admin/moderation?status=${status}`
    ).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load the moderation queue.');
      return null;
    });
    if (body) {
      setData(body);
      setError(null);
    }
  }, []);

  // The fetch is inlined rather than calling `load` directly, so no state is
  // written synchronously in the effect body.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const body = await adminGet<ModerationResponse>(
        `/api/admin/moderation?status=${tab}`
      ).catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Could not load the moderation queue.');
        }
        return null;
      });
      if (body && !cancelled) {
        setData(body);
        setError(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab]);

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
    await load(tab);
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
                  ? 'Nothing pending — the queue is clear.'
                  : t === 'APPROVED'
                    ? 'Nothing has been kept yet.'
                    : 'Nothing has been removed yet.'}
              </div>
            )}

            {data?.items.map((item) => (
              <ItemCard
                key={item.key}
                item={item}
                busy={busy === item.key}
                onResolve={(i, action) => void resolve(i, action)}
              />
            ))}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
