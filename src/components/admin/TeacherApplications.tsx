'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { AdminHeader } from '@/components/admin/AdminHeader';
import { Button } from '@/components/ui/button';
import { adminGet, adminWrite } from '@/lib/admin/client';
import { shortDate, type TeacherApplication } from '@/lib/admin/colleges';

const URL = '/api/teachers/applications';

/** Teacher applications with no college: approving makes the person a site-wide teacher. */
export default function TeacherApplications() {
  const [items, setItems] = useState<TeacherApplication[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const latest = useRef(0);

  const load = useCallback(async () => {
    const seq = ++latest.current;
    const body = await adminGet<{ items: TeacherApplication[] }>(URL).catch((err: unknown) => {
      if (seq === latest.current) setError(err instanceof Error ? err.message : 'Could not load applications.');
      return null;
    });
    if (body && seq === latest.current) {
      setItems(body.items);
      setError(null);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function decide(app: TeacherApplication, decision: 'APPROVED' | 'REJECTED') {
    if (busy) return;
    const who = app.user.name ?? 'this person';
    const ok = window.confirm(
      decision === 'APPROVED'
        ? `Approve ${who}? They become a teacher across all of North, not tied to a college.`
        : `Reject the application from ${who}?`
    );
    if (!ok) return;
    setBusy(app.id);
    const result = await adminWrite<{ ok: true }>(`${URL}/${app.id}`, { decision });
    if (result) toast.success(decision === 'APPROVED' ? 'Teacher approved' : 'Application rejected');
    // A 409 means someone else decided it; reload either way so the list is true.
    await load();
    setBusy(null);
  }

  return (
    <div>
      <AdminHeader
        title="Teachers"
        description="Applications to teach on North without a college. Approving makes the person a site-wide teacher."
      />
      <div className="space-y-3">
        {error && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}
        {!items && !error && <div className="h-32 animate-pulse rounded-md bg-muted/40" />}
        {items?.length === 0 && (
          <div className="flex h-32 items-center justify-center text-sm text-muted-foreground">
            No applications waiting.
          </div>
        )}
        {items?.map((app) => (
          <article
            key={app.id}
            aria-label={`Teacher application from ${app.user.name ?? app.user.email ?? app.user.id}`}
            className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="min-w-0 space-y-1">
              <p className="break-words font-medium">{app.user.name ?? '(no name)'}</p>
              {app.user.email && (
                <p className="break-all text-sm text-muted-foreground">{app.user.email}</p>
              )}
              <p className="whitespace-pre-wrap break-words text-sm">{app.note}</p>
              <p className="text-xs text-muted-foreground">Applied {shortDate(app.createdAt)}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button size="sm" disabled={busy !== null} onClick={() => void decide(app, 'APPROVED')}>
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={busy !== null}
                onClick={() => void decide(app, 'REJECTED')}
              >
                Reject
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
