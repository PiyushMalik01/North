'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AnnouncementForm, type AnnouncementDraft } from '@/components/admin/AnnouncementForm';
import { Button } from '@/components/ui/button';
import { adminGet, adminWrite } from '@/lib/admin/client';
import { messageFrom } from '@/lib/platform/sync';
import type { NotificationKindName } from '@/lib/notifications/types';

const URL = '/api/admin/announcements';

interface AnnouncementRow {
  id: string;
  kind: NotificationKindName;
  title: string;
  body: string;
  link: string | null;
  publishedAt: string;
  author: string | null;
  reads: number;
}

/** Compose an announcement for every learner, and withdraw old ones. */
export default function AnnouncementsManager() {
  const [items, setItems] = useState<AnnouncementRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const body = await adminGet<{ items: AnnouncementRow[] }>(URL).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load announcements.');
      return null;
    });
    if (body) {
      setItems(body.items);
      setError(null);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function send(draft: AnnouncementDraft): Promise<boolean> {
    setBusy('new');
    const sent = await adminWrite<{ id: string }>(URL, draft, 'POST');
    if (sent) {
      toast.success('Announcement sent');
      await load();
    }
    setBusy(null);
    return Boolean(sent);
  }

  async function withdraw(row: AnnouncementRow) {
    if (!window.confirm(`Withdraw "${row.title}" from every inbox?`)) return;
    setBusy(row.id);
    try {
      const res = await fetch(`${URL}/${row.id}`, { method: 'DELETE' });
      if (!res.ok) toast.error(await messageFrom(res, 'Could not withdraw it.'));
      else {
        toast.success('Announcement withdrawn');
        await load();
      }
    } catch {
      toast.error('Could not withdraw it - you may be offline.');
    }
    setBusy(null);
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Announcements"
        description="Messages that reach every learner's ping inbox."
      />

      <AnnouncementForm busy={busy === 'new'} onSubmit={send} />

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {!items && !error && <div className="h-32 animate-pulse rounded-md bg-muted/40" />}
      {items?.length === 0 && (
        <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
          No announcements sent yet.
        </div>
      )}

      <ul className="space-y-3">
        {items?.map((a) => (
          <li
            key={a.id}
            className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-border bg-card p-5"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-medium text-foreground">{a.title}</p>
              {a.body && (
                <p className="whitespace-pre-line text-sm text-muted-foreground">{a.body}</p>
              )}
              <p className="text-xs text-muted-foreground">
                {a.kind.toLowerCase()} · {new Date(a.publishedAt).toLocaleString()} ·{' '}
                {a.author ?? 'unknown author'} · read by {a.reads}
                {a.link ? ` · links to ${a.link}` : ''}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={busy === a.id}
              onClick={() => void withdraw(a)}
            >
              Withdraw
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
