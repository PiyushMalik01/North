'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { adminGet, adminWrite } from '@/lib/admin/client';
import { COLLEGE_ROLES, type AdminCollege, type CollegeMemberRow, type CollegeRole } from '@/lib/admin/colleges';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

type Action = { action: 'approve' | 'remove'; userId: string } | { action: 'setRole'; userId: string; role: CollegeRole };

/** Members of one college, pending and active, for a platform admin to run. */
export function CollegeMembersDialog({ college, onClose }: { college: AdminCollege | null; onClose: () => void }) {
  const [rows, setRows] = useState<CollegeMemberRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const slug = college?.slug;
  const url = `/api/colleges/${slug}/members`;

  const load = useCallback(async () => {
    if (!slug) return;
    const body = await adminGet<{ items: CollegeMemberRow[] }>(`/api/colleges/${slug}/members`).catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'Could not load members.');
      return null;
    });
    if (body) {
      setRows(body.items);
      setError(null);
    }
  }, [slug]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function act(body: Action) {
    if (busy) return;
    const row = rows?.find((r) => r.userId === body.userId);
    if (body.action === 'remove' && !window.confirm(`Remove ${row?.name ?? 'this member'} from ${college?.name}?`)) return;
    setBusy(body.userId);
    const result = await adminWrite<{ ok: true }>(url, body);
    if (result) toast.success('Member updated');
    await load();
    setBusy(null);
  }

  return (
    <Dialog open={!!college} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[85dvh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="break-words">Members of {college?.name}</DialogTitle>
          <DialogDescription>Approve people, remove them, or set a role. Names only, no emails.</DialogDescription>
        </DialogHeader>
        {error && <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        {!rows && !error && <div className="h-24 animate-pulse rounded-md bg-muted/40" />}
        {rows?.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No members yet.</p>}
        <ul className="space-y-2">
          {rows?.map((m) => (
            <li
              key={m.userId}
              aria-label={`Member ${m.name}`}
              className="flex flex-col gap-2 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="break-words text-sm font-medium">{m.name}</span>
                {m.status === 'PENDING' && <Badge variant="outline">Pending</Badge>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {m.status === 'PENDING' ? (
                  <Button size="sm" disabled={!!busy} onClick={() => void act({ action: 'approve', userId: m.userId })}>
                    Approve
                  </Button>
                ) : (
                  <select
                    aria-label={`Role of ${m.name}`}
                    value={m.role}
                    disabled={!!busy}
                    onChange={(e) => void act({ action: 'setRole', userId: m.userId, role: e.target.value as CollegeRole })}
                    className="h-8 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  >
                    {COLLEGE_ROLES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                )}
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => void act({ action: 'remove', userId: m.userId })}>
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
