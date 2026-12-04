'use client';

import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { adminGet } from '@/lib/admin/client';

interface Side {
  id: string;
  source: string;
  language: string | null;
  at: string;
  who: string;
}
interface Pair {
  similarity: number | null;
  submission: Side | null;
  matched: Side | null;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

function Code({ label, side }: { label: string; side: Side | null }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-sm font-medium text-foreground">{label}</p>
      {side ? (
        <>
          <p className="mb-2 text-xs text-muted-foreground">
            {side.who} · {side.language ?? 'language not recorded'} · {when(side.at)}
          </p>
          <pre className="max-h-[60vh] overflow-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed text-foreground">
            {side.source}
          </pre>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">The earlier submission was deleted.</p>
      )}
    </div>
  );
}

/** Two flagged submissions side by side. */
export function SimilarityPair({ id, onClose }: { id: string | null; onClose: () => void }) {
  const [pair, setPair] = useState<Pair | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    void adminGet<Pair>(`/api/admin/similarity/${id}`)
      .then((p) => !cancelled && (setPair(p), setError(null)))
      .catch(
        (e: unknown) =>
          !cancelled && setError(e instanceof Error ? e.message : 'Could not load the pair.')
      );
    return () => {
      cancelled = true;
    };
  }, [id]);

  const shown = pair && pair.submission?.id === id ? pair : null;
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[95vw] max-w-6xl p-6 sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>Compare submissions</DialogTitle>
          <DialogDescription>
            {shown?.similarity != null
              ? `${Math.round(shown.similarity * 100)}% of the structure matches. Names, strings and numbers are ignored, so short or textbook answers can match honestly.`
              : 'Loading...'}
          </DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {shown && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Code label="Flagged submission" side={shown.submission} />
            <Code label="Earlier pass it matches" side={shown.matched} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
