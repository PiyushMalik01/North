'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { IssueItem } from '@/lib/newsletter/types';

const MAX = 20;

/** The curated links of one issue: title, address and a one-line note each. */
export function ItemsEditor({
  items,
  onChange,
}: {
  items: IssueItem[];
  onChange: (items: IssueItem[]) => void;
}) {
  const set = (i: number, patch: Partial<IssueItem>) =>
    onChange(items.map((it, j) => (j === i ? { ...it, ...patch } : it)));
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">
        Links ({items.length} of {MAX})
      </legend>
      {items.map((it, i) => (
        <div
          key={i}
          className="grid gap-2 rounded-md border border-border p-3 md:grid-cols-[1fr_1fr_auto]"
        >
          <Input
            aria-label={`Link ${i + 1} title`}
            placeholder="Title"
            required
            value={it.title}
            onChange={(e) => set(i, { title: e.target.value })}
          />
          <Input
            aria-label={`Link ${i + 1} address`}
            placeholder="https://"
            required
            value={it.url}
            onChange={(e) => set(i, { url: e.target.value })}
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Remove link ${i + 1}`}
            onClick={() => onChange(items.filter((_, j) => j !== i))}
          >
            <Trash2 size={15} />
          </Button>
          <Input
            aria-label={`Link ${i + 1} note`}
            placeholder="Why it is worth reading (optional)"
            className="md:col-span-3"
            value={it.note}
            onChange={(e) => set(i, { note: e.target.value })}
          />
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={items.length >= MAX}
        onClick={() => onChange([...items, { title: '', url: '', note: '' }])}
      >
        <Plus size={15} /> Add link
      </Button>
    </fieldset>
  );
}
