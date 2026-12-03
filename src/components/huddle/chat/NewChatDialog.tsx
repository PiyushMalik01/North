'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useBlocks, useSetBlock, useStartThread } from '@/lib/huddle/hooks';
import type { PersonDTO } from '@/lib/huddle/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PeoplePicker } from './PeoplePicker';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const MAX_PICKED = 11;

function NewChatForm({ onCreated, groupOnly }: { onCreated: (threadId: string) => void; groupOnly: boolean }) {
  const [picked, setPicked] = useState<PersonDTO[]>([]);
  const [name, setName] = useState('');
  const [share, setShare] = useState(true);
  const start = useStartThread();
  const blocked = useBlocks().data ?? [];
  const setBlock = useSetBlock();

  const isPicked = (id: string) => picked.some((p) => p.id === id);
  const toggle = (p: PersonDTO) =>
    setPicked((cur) => (isPicked(p.id) ? cur.filter((c) => c.id !== p.id) : [...cur, p]));
  const group = groupOnly || picked.length > 1;
  const ready = picked.length > 0 && (!group || name.trim().length > 0);

  const submit = () =>
    start.mutate(
      { userIds: picked.map((p) => p.id), ...(group ? { name: name.trim(), group: true, share } : {}) },
      {
        onSuccess: (thread) => onCreated(thread.id),
        onError: (err) => toast.error(err.message),
      },
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) submit();
      }}
      className="grid gap-3"
    >
      <PeoplePicker picked={picked} onToggle={toggle} max={MAX_PICKED} />

      {group && (
        <div className="grid gap-1.5">
          <Label htmlFor="chat-name">Group name</Label>
          <Input
            id="chat-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            placeholder="Study crew"
          />
        </div>
      )}

      {groupOnly && (
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={share}
            onChange={(e) => setShare(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--ink)]"
          />
          <span className="min-w-0">
            <span className="block text-[13px] font-bold text-[var(--ink)]">Share my progress with this hub</span>
            <span className="block text-[12px] text-[var(--ink-2)]">
              Members see your XP, streak, lessons and passed tests for this week, and nothing else.
            </span>
          </span>
        </label>
      )}

      <Button type="submit" disabled={!ready || start.isPending}>
        {groupOnly ? 'Create hub' : group ? 'Start group' : 'Start chat'}
      </Button>

      {blocked.length > 0 && (
        <section className="grid gap-1.5 border-t border-[var(--line)] pt-3" aria-label="Blocked people">
          <h3 className="text-[12px] font-bold text-[var(--ink)]">Blocked people</h3>
          <ul className="grid gap-1">
            {blocked.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[13px] text-[var(--ink-2)]">{b.name}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={setBlock.isPending}
                  onClick={() =>
                    setBlock.mutate(
                      { userId: b.id, block: false },
                      { onError: (err) => toast.error(err.message) },
                    )
                  }
                >
                  Unblock
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </form>
  );
}

export function NewChatDialog({
  open,
  onOpenChange,
  onCreated,
  groupOnly = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (threadId: string) => void;
  /** A hub: always a named group, even with one other person. */
  groupOnly?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="napp bg-[var(--panel)] text-[var(--ink)]">
        <DialogHeader>
          <DialogTitle>{groupOnly ? 'New hub' : 'New chat'}</DialogTitle>
          <DialogDescription>
            {groupOnly
              ? 'Name your hub and pick the people to study with.'
              : 'Pick one person for a direct chat, or several for a group.'}
          </DialogDescription>
        </DialogHeader>
        <NewChatForm
          groupOnly={groupOnly}
          onCreated={(id) => {
            onOpenChange(false);
            onCreated(id);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
