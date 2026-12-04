'use client';

import { useEffect, useState } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { adminGet } from '@/lib/admin/client';
import { SimilarityPair } from './SimilarityPair';

interface Item {
  id: string;
  challenge: string;
  similarity: number;
  language: string | null;
  at: string;
  who: string;
  matchedWho: string;
  matchedAt: string | null;
}
interface Res {
  items: Item[];
  nextCursor: string | null;
}

const THRESHOLDS = [0.6, 0.75, 0.9];
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

/** Coding passes that look like an earlier pass by someone else, highest overlap first. */
export default function SimilarityQueue() {
  const [min, setMin] = useState(0.6);
  const [data, setData] = useState<{ min: number; res: Res } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void adminGet<Res>(`/api/admin/similarity?min=${min}`)
      .then((res) => !cancelled && (setData({ min, res }), setError(null)))
      .catch(
        (e: unknown) => !cancelled && setError(e instanceof Error ? e.message : 'Could not load.')
      );
    return () => {
      cancelled = true;
    };
  }, [min]);

  async function loadMore() {
    if (!data?.res.nextCursor) return;
    setMore(true);
    try {
      const res = await adminGet<Res>(
        `/api/admin/similarity?min=${data.min}&cursor=${data.res.nextCursor}`
      );
      setData({
        min: data.min,
        res: { items: [...data.res.items, ...res.items], nextCursor: res.nextCursor },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load more.');
    } finally {
      setMore(false);
    }
  }

  const items = data?.min === min ? data.res.items : null;
  return (
    <div className="space-y-6">
      <AdminHeader
        title="Code similarity"
        description="Passing code that shares most of its structure with an earlier pass by someone else. A prompt to look, not proof of copying."
      />
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">At least</span>
        {THRESHOLDS.map((t) => (
          <Button
            key={t}
            size="sm"
            variant={t === min ? 'default' : 'outline'}
            onClick={() => setMin(t)}
          >
            {Math.round(t * 100)}%
          </Button>
        ))}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!items && !error && <p className="text-sm text-muted-foreground">Loading...</p>}
      {items && items.length === 0 && (
        <p className="text-sm text-muted-foreground">Nothing at or above this overlap.</p>
      )}
      {items && items.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {items.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-3 p-4">
              <Badge variant={i.similarity >= 0.9 ? 'destructive' : 'secondary'}>
                {Math.round(i.similarity * 100)}%
              </Badge>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{i.challenge}</p>
                <p className="text-xs text-muted-foreground">
                  {i.who} ({day(i.at)}) matches {i.matchedWho}
                  {i.matchedAt ? ` (${day(i.matchedAt)})` : ''} ·{' '}
                  {i.language ?? 'language not recorded'}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setOpen(i.id)}>
                Compare
              </Button>
            </li>
          ))}
        </ul>
      )}
      {data?.res.nextCursor && data.min === min && (
        <Button variant="outline" size="sm" disabled={more} onClick={() => void loadMore()}>
          Load more
        </Button>
      )}
      <SimilarityPair id={open} onClose={() => setOpen(null)} />
    </div>
  );
}
