'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { messageFrom } from '@/lib/platform/sync';
import { FIELD } from '@/components/admin/market/types';
import { ItemsEditor } from './ItemsEditor';
import type { AdminNewsletter, IssueDraft } from './types';

/** Write or edit a draft issue. Sending happens from the list, after saving. */
export function IssueEditor({
  initial,
  nodes,
  busy,
  onSave,
  onCancel,
}: {
  initial: IssueDraft;
  nodes: AdminNewsletter['nodes'];
  busy: boolean;
  onSave: (d: IssueDraft) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState<IssueDraft>(initial);
  const [drafting, setDrafting] = useState(false);
  const set = (p: Partial<IssueDraft>) => setD((x) => ({ ...x, ...p }));

  async function draftWithAI() {
    setDrafting(true);
    try {
      const res = await fetch('/api/admin/newsletter/summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId: d.nodeId, items: d.items }),
      });
      if (!res.ok) toast.error(await messageFrom(res, 'Could not draft a summary.'));
      else set({ summary: ((await res.json()) as { summary: string }).summary });
    } catch {
      toast.error('Could not draft a summary - you may be offline.');
    }
    setDrafting(false);
  }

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
          <Label htmlFor="n-skill">Skill</Label>
          <select
            id="n-skill"
            className={FIELD}
            required
            value={d.nodeId}
            onChange={(e) => set({ nodeId: e.target.value })}
          >
            <option value="" disabled>
              Pick a skill
            </option>
            {nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.name} ({n.subscribers} following)
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="n-title">Title</Label>
          <Input
            id="n-title"
            required
            maxLength={140}
            value={d.title}
            onChange={(e) => set({ title: e.target.value })}
          />
        </div>
      </div>

      <ItemsEditor items={d.items} onChange={(items) => set({ items })} />

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="n-summary">Summary</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={drafting || !d.nodeId || d.items.length === 0}
            onClick={() => void draftWithAI()}
          >
            <Sparkles size={14} /> {drafting ? 'Drafting...' : 'Draft from the links with AI'}
          </Button>
        </div>
        <Textarea
          id="n-summary"
          required
          rows={6}
          maxLength={4000}
          value={d.summary}
          onChange={(e) => set({ summary: e.target.value })}
        />
        <p className="text-xs text-muted-foreground">
          Two short paragraphs. Read and edit an AI draft before saving.
        </p>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving...' : 'Save draft'}
        </Button>
      </div>
    </form>
  );
}
