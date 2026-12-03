'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { AdminFirm, AdminRole } from './types';

export type FirmDraft = Omit<AdminFirm, 'id'>;

export const emptyFirm = (): FirmDraft => ({
  slug: '',
  name: '',
  blurb: '',
  sector: '',
  url: '',
  stack: [],
  published: true,
  sortOrder: 0,
  roleIds: [],
});

/** Edit one company and the roles it hires for. */
export function FirmEditor({
  initial,
  roles,
  busy,
  onSave,
  onCancel,
}: {
  initial: FirmDraft;
  roles: AdminRole[];
  busy: boolean;
  onSave: (draft: FirmDraft) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState<FirmDraft>(initial);
  const [stack, setStack] = useState(initial.stack.join(', '));
  const set = (p: Partial<FirmDraft>) => setD((x) => ({ ...x, ...p }));
  const toggle = (id: string) =>
    set({
      roleIds: d.roleIds.includes(id) ? d.roleIds.filter((r) => r !== id) : [...d.roleIds, id],
    });

  return (
    <form
      className="space-y-6 rounded-lg border border-border bg-card p-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({
          ...d,
          stack: stack
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        });
      }}
    >
      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="f-name">Name</Label>
          <Input
            id="f-name"
            required
            value={d.name}
            onChange={(e) => set({ name: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="f-slug">Slug</Label>
          <Input
            id="f-slug"
            required
            value={d.slug}
            onChange={(e) => set({ slug: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="f-sector">Sector</Label>
          <Input
            id="f-sector"
            required
            value={d.sector}
            onChange={(e) => set({ sector: e.target.value })}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="f-blurb">One line about them</Label>
        <Textarea
          id="f-blurb"
          required
          rows={2}
          value={d.blurb}
          onChange={(e) => set({ blurb: e.target.value })}
        />
      </div>
      <div className="grid gap-6 md:grid-cols-[1fr_1fr_120px]">
        <div className="space-y-2">
          <Label htmlFor="f-url">Website</Label>
          <Input
            id="f-url"
            value={d.url ?? ''}
            onChange={(e) => set({ url: e.target.value })}
            placeholder="https://"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="f-stack">Stack (comma separated)</Label>
          <Input id="f-stack" value={stack} onChange={(e) => setStack(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="f-order">Order</Label>
          <Input
            id="f-order"
            type="number"
            min={0}
            value={d.sortOrder}
            onChange={(e) => set({ sortOrder: Number(e.target.value) })}
          />
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Hires for</legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((r) => (
            <label key={r.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                checked={d.roleIds.includes(r.id)}
                onChange={() => toggle(r.id)}
              />
              {r.title}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={d.published}
            onChange={(e) => set({ published: e.target.checked })}
          />
          Published
        </label>
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? 'Saving...' : 'Save company'}
          </Button>
        </div>
      </div>
    </form>
  );
}
