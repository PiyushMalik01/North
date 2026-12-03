'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useAddMembers, useHubBoard, useRemoveMember } from '@/lib/huddle/hooks';
import type { PersonDTO } from '@/lib/huddle/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PeoplePicker } from '../chat/PeoplePicker';

const HUB_MAX = 12;

function AddMembers({ threadId, memberIds, onDone }: { threadId: string; memberIds: string[]; onDone: () => void }) {
  const [picked, setPicked] = useState<PersonDTO[]>([]);
  const add = useAddMembers(threadId);
  const toggle = (p: PersonDTO) =>
    setPicked((cur) => (cur.some((c) => c.id === p.id) ? cur.filter((c) => c.id !== p.id) : [...cur, p]));
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate(
          picked.map((p) => p.id),
          { onSuccess: onDone, onError: (err) => toast.error(err.message) },
        );
      }}
    >
      <PeoplePicker
        picked={picked}
        onToggle={toggle}
        max={HUB_MAX - memberIds.length}
        hide={memberIds}
        id="hub-people"
      />
      <Button type="submit" disabled={picked.length === 0 || add.isPending}>
        Add to hub
      </Button>
    </form>
  );
}

/** Owner controls: add people, remove people. Everyone else sees nothing here. */
export function HubMembers({ threadId, meId }: { threadId: string; meId: string | undefined }) {
  const [adding, setAdding] = useState(false);
  const members = useHubBoard(threadId).data?.members ?? [];
  const remove = useRemoveMember(threadId);
  const amOwner = members.some((m) => m.id === meId && m.isOwner);
  if (!amOwner) return null;

  return (
    <section className="grid gap-2.5" aria-label="Members">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[14px] font-bold text-[var(--ink)]">
          Members <span className="font-semibold text-[var(--ink-3)]">{members.length} of {HUB_MAX}</span>
        </h2>
        <Button type="button" variant="outline" size="sm" disabled={members.length >= HUB_MAX} onClick={() => setAdding(true)}>
          Add people
        </Button>
      </div>
      <ul className="divide-y divide-[var(--line)] rounded-[18px] border border-[var(--line)] bg-[var(--panel)]">
        {members.map((m) => (
          <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="min-w-0 truncate text-[13px] text-[var(--ink)]">{m.name}</span>
            {m.id !== meId && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={remove.isPending}
                aria-label={`Remove ${m.name}`}
                onClick={() => remove.mutate(m.id, { onError: (err) => toast.error(err.message) })}
              >
                Remove
              </Button>
            )}
          </li>
        ))}
      </ul>
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="napp bg-[var(--panel)] text-[var(--ink)]">
          <DialogHeader>
            <DialogTitle>Add people</DialogTitle>
            <DialogDescription>They join the hub chat and decide for themselves whether to share.</DialogDescription>
          </DialogHeader>
          <AddMembers threadId={threadId} memberIds={members.map((m) => m.id)} onDone={() => setAdding(false)} />
        </DialogContent>
      </Dialog>
    </section>
  );
}
