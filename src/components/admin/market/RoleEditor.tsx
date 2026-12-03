'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SkillWeights } from './SkillWeights';
import { FIELD, type AdminMarket, type AdminRole } from './types';

export type RoleDraft = Omit<AdminRole, 'id'>;

export const emptyRole = (): RoleDraft => ({
  slug: '',
  title: '',
  summary: '',
  demand: 50,
  trend: 'FLAT',
  salaryMinLpa: null,
  salaryMaxLpa: null,
  source: '',
  sourceUrl: '',
  asOf: new Date().toISOString().slice(0, 10),
  published: true,
  sortOrder: 0,
  skills: [],
});

const num = (v: string) => (v.trim() === '' ? null : Number(v));

/** Edit every field of one role, its skill weights included. */
export function RoleEditor({
  initial,
  nodes,
  busy,
  onSave,
  onCancel,
}: {
  initial: RoleDraft;
  nodes: AdminMarket['nodes'];
  busy: boolean;
  onSave: (draft: RoleDraft) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState<RoleDraft>(initial);
  const set = (p: Partial<RoleDraft>) => setD((x) => ({ ...x, ...p }));

  return (
    <form
      className="space-y-6 rounded-lg border border-border bg-card p-6"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(d);
      }}
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="r-title">Title</Label>
          <Input
            id="r-title"
            required
            value={d.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="r-slug">Slug</Label>
          <Input
            id="r-slug"
            required
            value={d.slug}
            onChange={(e) => set({ slug: e.target.value })}
            placeholder="frontend-engineer"
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="r-summary">Summary</Label>
        <Textarea
          id="r-summary"
          required
          rows={2}
          value={d.summary}
          onChange={(e) => set({ summary: e.target.value })}
        />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-2">
          <Label htmlFor="r-demand">Demand (0-100)</Label>
          <Input
            id="r-demand"
            type="number"
            min={0}
            max={100}
            value={d.demand}
            onChange={(e) => set({ demand: Number(e.target.value) })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="r-trend">Trend</Label>
          <select
            id="r-trend"
            className={FIELD}
            value={d.trend}
            onChange={(e) => set({ trend: e.target.value as RoleDraft['trend'] })}
          >
            <option value="UP">Rising</option>
            <option value="FLAT">Steady</option>
            <option value="DOWN">Cooling</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="r-min">Pay from (LPA)</Label>
          <Input
            id="r-min"
            type="number"
            min={0}
            value={d.salaryMinLpa ?? ''}
            onChange={(e) => set({ salaryMinLpa: num(e.target.value) })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="r-max">Pay to (LPA)</Label>
          <Input
            id="r-max"
            type="number"
            min={0}
            value={d.salaryMaxLpa ?? ''}
            onChange={(e) => set({ salaryMaxLpa: num(e.target.value) })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="r-asof">Checked on</Label>
          <Input
            id="r-asof"
            type="date"
            required
            value={d.asOf}
            onChange={(e) => set({ asOf: e.target.value })}
          />
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-[1fr_1fr_120px]">
        <div className="space-y-2">
          <Label htmlFor="r-source">Source</Label>
          <Input
            id="r-source"
            required
            value={d.source}
            onChange={(e) => set({ source: e.target.value })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="r-url">Source link (optional)</Label>
          <Input
            id="r-url"
            value={d.sourceUrl ?? ''}
            onChange={(e) => set({ sourceUrl: e.target.value })}
            placeholder="https://"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="r-order">Order</Label>
          <Input
            id="r-order"
            type="number"
            min={0}
            value={d.sortOrder}
            onChange={(e) => set({ sortOrder: Number(e.target.value) })}
          />
        </div>
      </div>
      <SkillWeights nodes={nodes} skills={d.skills} onChange={(skills) => set({ skills })} />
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
            {busy ? 'Saving...' : 'Save role'}
          </Button>
        </div>
      </div>
    </form>
  );
}
