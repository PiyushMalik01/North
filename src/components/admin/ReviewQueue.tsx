'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AdminHeader } from '@/components/admin/AdminHeader';
import { ReviewCard } from '@/components/admin/ReviewCard';
import { adminGet, adminWrite, type ReviewItem, type ReviewsResponse } from '@/lib/admin/client';

const URL = '/api/admin/assessments/reviews';

/** Written answers waiting for a person to mark them. */
export default function ReviewQueue() {
  const [items, setItems] = useState<ReviewItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const body = await adminGet<ReviewsResponse>(URL).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load the review queue.');
      return null;
    });
    if (body) {
      setItems(body.items);
      setError(null);
    }
  }, []);

  // Deferred a tick so no state is written synchronously in the effect body.
  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function submit(item: ReviewItem, scorePercent: number, feedback: string) {
    setBusy(item.id);
    const result = await adminWrite<{ ok: true }>(
      URL,
      { sectionId: item.id, scorePercent, feedback },
      'POST'
    );
    // Stay busy until the list has reloaded, so a scored card cannot be sent twice.
    if (result) {
      toast.success('Review saved');
      await load();
    }
    setBusy(null);
  }

  return (
    <div>
      <AdminHeader title="Reviews" description="Mark written answers that the AI could not." />

      <div className="space-y-3">
        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {!items && !error && <div className="h-32 animate-pulse rounded-md bg-muted/40" />}

        {items?.length === 0 && (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            Nothing waiting for review.
          </div>
        )}

        {items?.map((item) => (
          <ReviewCard
            key={item.id}
            item={item}
            busy={busy === item.id}
            onSubmit={(i, score, feedback) => void submit(i, score, feedback)}
          />
        ))}
      </div>
    </div>
  );
}
