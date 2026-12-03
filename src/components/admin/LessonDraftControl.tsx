'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { adminGet } from '@/lib/admin/client';
import { messageFrom } from '@/lib/platform/sync';
import type { AdminTree } from '@/lib/skills/admin';

/** Picks a skill and asks the AI for a draft note, which lands in the queue below. */
export function LessonDraftControl({ onDrafted }: { onDrafted: () => Promise<void> }) {
  const [nodes, setNodes] = useState<{ id: string; name: string }[]>([]);
  const [nodeId, setNodeId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notConnected, setNotConnected] = useState(false);

  useEffect(() => {
    adminGet<{ trees: AdminTree[] }>('/api/admin/skills')
      .then(({ trees }) =>
        setNodes(trees.flatMap((t) => t.nodes.map((n) => ({ id: n.id, name: `${t.name}: ${n.name}` })))),
      )
      .catch(() => toast.error('Could not load the skills list.'));
  }, []);

  async function draft() {
    if (!nodeId || busy) return;
    setBusy(true);
    setNotConnected(false);
    try {
      const res = await fetch('/api/admin/lessons/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId }),
      });
      if (res.ok) {
        toast.success('Draft added to the queue');
        await onDrafted();
      } else if (res.status === 503) {
        setNotConnected(true);
      } else if (res.status === 429) {
        toast.error('Too many drafts in a row. Wait a minute and try again.');
      } else {
        toast.error(await messageFrom(res, 'The draft could not be made.'));
      }
    } catch {
      toast.error('The draft could not be made - you may be offline.');
    }
    setBusy(false);
  }

  return (
    <div className="mb-6 space-y-2 rounded-md border border-border p-4">
      <p className="text-sm font-medium">Draft a note with AI</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select value={nodeId} onValueChange={(v) => setNodeId(v ?? '')}>
          <SelectTrigger className="w-full sm:max-w-sm" aria-label="Skill to draft a note for">
            <SelectValue placeholder="Pick a skill" />
          </SelectTrigger>
          <SelectContent>
            {nodes.map((n) => (
              <SelectItem key={n.id} value={n.id}>
                {n.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button disabled={!nodeId || busy} onClick={() => void draft()}>
          {busy ? 'Drafting...' : 'Draft a note'}
        </Button>
      </div>
      {notConnected && (
        <p role="alert" className="text-sm text-destructive">
          Connect an AI provider in{' '}
          <Link href="/admin/ai" className="underline">
            /admin/ai
          </Link>{' '}
          first.
        </p>
      )}
    </div>
  );
}
