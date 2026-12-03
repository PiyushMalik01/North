'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { AdminHeader } from '@/components/admin/AdminHeader';
import { LessonDraftControl } from '@/components/admin/LessonDraftControl';
import { LessonReviewCard, type LessonEdits } from '@/components/admin/LessonReviewCard';
import { adminGet, adminWrite } from '@/lib/admin/client';
import type { LessonReviewItem } from '@/lib/lessons/reviews';

const URL = '/api/admin/lessons/reviews';

/** Draft and flagged lessons waiting for a person to publish, keep or reject. */
export default function LessonReviewQueue() {
  const [items, setItems] = useState<LessonReviewItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const body = await adminGet<{ items: LessonReviewItem[] }>(URL).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load the lesson queue.');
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

  async function act(item: LessonReviewItem, action: 'publish' | 'keep' | 'reject', e: LessonEdits) {
    if (busy) return;
    setBusy(item.id);
    const edits =
      action === 'publish'
        ? {
            title: e.title,
            body: e.body,
            explainPrompt: e.explainPrompt.trim() || null,
            modelAnswer: e.modelAnswer.trim() || null,
          }
        : {};
    const result = await adminWrite<{ ok: true }>(URL, { id: item.id, action, ...edits }, 'POST');
    if (result) toast.success(action === 'publish' ? 'Saved' : action === 'keep' ? 'Kept' : 'Rejected');
    // Reload either way: a 409 means another admin already handled this item.
    await load();
    setBusy(null);
  }

  return (
    <div>
      <AdminHeader
        title="Lessons"
        description="Review AI drafts and lessons learners keep marking unhelpful."
      />
      <LessonDraftControl onDrafted={load} />

      <div className="space-y-3">
        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}
        {!items && !error && <div className="h-32 animate-pulse rounded-md bg-muted/40" />}
        {items?.length === 0 && (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            No lessons need review.
          </div>
        )}
        {items?.map((item) => (
          <LessonReviewCard
            key={item.id}
            item={item}
            busy={busy !== null}
            onAct={(action, edits) => void act(item, action, edits)}
          />
        ))}
      </div>
    </div>
  );
}
