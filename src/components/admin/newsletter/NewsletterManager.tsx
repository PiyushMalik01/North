'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Button } from '@/components/ui/button';
import { adminGet } from '@/lib/admin/client';
import { messageFrom } from '@/lib/platform/sync';
import { IssueEditor } from './IssueEditor';
import type { AdminIssue, AdminNewsletter, IssueDraft } from './types';

const BASE = '/api/admin/newsletter';
const empty = (): IssueDraft => ({ nodeId: '', title: '', summary: '', items: [] });

async function call(
  url: string,
  method: 'POST' | 'PUT' | 'DELETE',
  body?: unknown
): Promise<Response | null> {
  try {
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) toast.error(await messageFrom(res, 'That did not work.'));
    return res.ok ? res : null;
  } catch {
    toast.error('That did not work - you may be offline.');
    return null;
  }
}

/** Per-skill newsletter issues: write a draft, send it, watch delivery. */
export default function NewsletterManager() {
  const [data, setData] = useState<AdminNewsletter | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const body = await adminGet<AdminNewsletter>(BASE).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load the newsletter.');
      return null;
    });
    if (body) {
      setData(body);
      setError(null);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function save(id: string | null, draft: IssueDraft) {
    setBusy(true);
    if (await call(id ? `${BASE}/${id}` : BASE, id ? 'PUT' : 'POST', draft)) {
      toast.success('Draft saved');
      setEditing(null);
      await load();
    }
    setBusy(false);
  }

  async function send(issue: AdminIssue) {
    const n = data?.nodes.find((x) => x.id === issue.nodeId)?.subscribers ?? 0;
    if (
      !window.confirm(
        `Send "${issue.title}" to ${n} learner${n === 1 ? '' : 's'}? It cannot be edited after.`
      )
    )
      return;
    setBusy(true);
    const res = await call(`${BASE}/${issue.id}/send`, 'POST');
    if (res) {
      const r = (await res.json()) as { subscribers: number; sent: number };
      toast.success(`In ${r.subscribers} inboxes; ${r.sent} emails sent so far`);
      await load();
    }
    setBusy(false);
  }

  async function remove(issue: AdminIssue) {
    if (!window.confirm(`Delete the draft "${issue.title}"?`)) return;
    if (await call(`${BASE}/${issue.id}`, 'DELETE')) await load();
  }

  if (error)
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
        {error}
      </div>
    );
  if (!data) return <div className="h-32 animate-pulse rounded-md bg-muted/40" />;

  return (
    <div className="space-y-8">
      <AdminHeader
        title="Newsletter"
        description="Curated reading per skill. Sending puts an issue in every follower's inbox and emails it in batches."
      >
        <Button onClick={() => setEditing('new')}>New issue</Button>
      </AdminHeader>

      {data.transport === 'log' && (
        <p className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
          Email is in log mode: nothing leaves the server until RESEND_API_KEY and EMAIL_FROM are
          set. Inbox delivery works either way.
        </p>
      )}

      {editing === 'new' && (
        <IssueEditor
          initial={empty()}
          nodes={data.nodes}
          busy={busy}
          onSave={(d) => void save(null, d)}
          onCancel={() => setEditing(null)}
        />
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Issues ({data.issues.length})</h2>
        {data.issues.length === 0 && (
          <p className="text-sm text-muted-foreground">No issues yet.</p>
        )}
        {data.issues.map((i) =>
          editing === i.id ? (
            <IssueEditor
              key={i.id}
              initial={{ nodeId: i.nodeId, title: i.title, summary: i.summary, items: i.items }}
              nodes={data.nodes}
              busy={busy}
              onSave={(d) => void save(i.id, d)}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <div
              key={i.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-5"
            >
              <div className="min-w-0">
                <p className="font-medium text-foreground">{i.title}</p>
                <p className="text-xs text-muted-foreground">
                  {i.skillName} · {i.status.toLowerCase()}
                  {i.status !== 'DRAFT' &&
                    ` · ${i.deliveries.SENT ?? 0} emailed, ${i.deliveries.FAILED ?? 0} failed, ${i.deliveries.SKIPPED ?? 0} skipped`}
                </p>
              </div>
              {i.status === 'DRAFT' && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditing(i.id)}>
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => void remove(i)}>
                    Delete
                  </Button>
                  <Button size="sm" disabled={busy} onClick={() => void send(i)}>
                    Send
                  </Button>
                </div>
              )}
            </div>
          )
        )}
      </section>
    </div>
  );
}
