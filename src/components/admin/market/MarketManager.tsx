'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { Button } from '@/components/ui/button';
import { adminGet } from '@/lib/admin/client';
import { messageFrom } from '@/lib/platform/sync';
import { FirmEditor, emptyFirm, type FirmDraft } from './FirmEditor';
import { RoleEditor, emptyRole, type RoleDraft } from './RoleEditor';
import type { AdminMarket } from './types';

const BASE = '/api/admin/market';
type Editing = { kind: 'role' | 'firm'; id: string | null } | null;

async function write(
  url: string,
  method: 'POST' | 'PUT' | 'DELETE',
  body?: unknown
): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) toast.error(await messageFrom(res, 'That change could not be saved.'));
    return res.ok;
  } catch {
    toast.error('That change could not be saved - you may be offline.');
    return false;
  }
}

/** The careers dataset: roles with their skills, and the companies that hire for them. */
export default function MarketManager() {
  const [data, setData] = useState<AdminMarket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const body = await adminGet<AdminMarket>(`${BASE}/roles`).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load the careers data.');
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

  async function save(kind: 'role' | 'firm', id: string | null, full: RoleDraft | FirmDraft) {
    setBusy(true);
    // The editors start from a stored row; its id travels in the address, not the body.
    const draft = Object.fromEntries(Object.entries(full).filter(([k]) => k !== 'id'));
    const url = `${BASE}/${kind}s${id ? `/${id}` : ''}`;
    if (await write(url, id ? 'PUT' : 'POST', draft)) {
      toast.success(kind === 'role' ? 'Role saved' : 'Company saved');
      setEditing(null);
      await load();
    }
    setBusy(false);
  }

  async function remove(kind: 'role' | 'firm', id: string, name: string) {
    if (!window.confirm(`Delete ${name}? Learners stop seeing it at once.`)) return;
    if (await write(`${BASE}/${kind}s/${id}`, 'DELETE')) {
      toast.success('Deleted');
      await load();
    }
  }

  if (error)
    return (
      <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
        {error}
      </div>
    );
  if (!data) return <div className="h-32 animate-pulse rounded-md bg-muted/40" />;

  const isEditing = (kind: 'role' | 'firm', id: string | null) =>
    editing?.kind === kind && editing.id === id;

  return (
    <div className="space-y-8">
      <AdminHeader
        title="Careers data"
        description="Roles, the skills they need, and the companies that hire for them. Changes show in the field zone at once."
      >
        <Button variant="outline" onClick={() => setEditing({ kind: 'firm', id: null })}>
          Add company
        </Button>
        <Button onClick={() => setEditing({ kind: 'role', id: null })}>Add role</Button>
      </AdminHeader>

      {isEditing('role', null) && (
        <RoleEditor
          initial={emptyRole()}
          nodes={data.nodes}
          busy={busy}
          onSave={(d) => void save('role', null, d)}
          onCancel={() => setEditing(null)}
        />
      )}
      {isEditing('firm', null) && (
        <FirmEditor
          initial={emptyFirm()}
          roles={data.roles}
          busy={busy}
          onSave={(d) => void save('firm', null, d)}
          onCancel={() => setEditing(null)}
        />
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Roles ({data.roles.length})</h2>
        {data.roles.map((r) =>
          isEditing('role', r.id) ? (
            <RoleEditor
              key={r.id}
              initial={r}
              nodes={data.nodes}
              busy={busy}
              onSave={(d) => void save('role', r.id, d)}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <Row
              key={r.id}
              title={r.title}
              meta={`${r.published ? 'published' : 'hidden'} · demand ${r.demand} · ${r.skills.length} skills · checked ${r.asOf}`}
              onEdit={() => setEditing({ kind: 'role', id: r.id })}
              onDelete={() => void remove('role', r.id, r.title)}
            />
          )
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Companies ({data.firms.length})</h2>
        {data.firms.map((f) =>
          isEditing('firm', f.id) ? (
            <FirmEditor
              key={f.id}
              initial={f}
              roles={data.roles}
              busy={busy}
              onSave={(d) => void save('firm', f.id, d)}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <Row
              key={f.id}
              title={f.name}
              meta={`${f.published ? 'published' : 'hidden'} · ${f.sector} · ${f.roleIds.length} roles`}
              onEdit={() => setEditing({ kind: 'firm', id: f.id })}
              onDelete={() => void remove('firm', f.id, f.name)}
            />
          )
        )}
      </section>
    </div>
  );
}

function Row({
  title,
  meta,
  onEdit,
  onDelete,
}: {
  title: string;
  meta: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-5">
      <div className="min-w-0">
        <p className="font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{meta}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onEdit}>
          Edit
        </Button>
        <Button variant="outline" size="sm" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </div>
  );
}
