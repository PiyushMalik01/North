'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { usePeopleSearch, useStartThread } from '@/lib/huddle/hooks';
import type { PersonDTO } from '@/lib/huddle/types';
import { Chip } from '@/components/app/ui/Chip';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const MAX_PICKED = 11;

function NewChatForm({ onCreated }: { onCreated: (threadId: string) => void }) {
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [picked, setPicked] = useState<PersonDTO[]>([]);
  const [name, setName] = useState('');
  const start = useStartThread();
  const results = usePeopleSearch(debounced).data ?? [];

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  const isPicked = (id: string) => picked.some((p) => p.id === id);
  const toggle = (p: PersonDTO) =>
    setPicked((cur) => (isPicked(p.id) ? cur.filter((c) => c.id !== p.id) : [...cur, p]));
  const group = picked.length > 1;
  const ready = picked.length > 0 && (!group || name.trim().length > 0);

  const submit = () =>
    start.mutate(
      { userIds: picked.map((p) => p.id), ...(group ? { name: name.trim() } : {}) },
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
      <div className="grid gap-1.5">
        <Label htmlFor="chat-people">Find people</Label>
        <Input
          id="chat-people"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name"
          autoComplete="off"
          autoFocus
        />
      </div>

      {picked.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Picked people">
          {picked.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => toggle(p)}
                aria-label={`Remove ${p.name}`}
                className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
              >
                <Chip variant="ink" icon={X}>
                  {p.name}
                </Chip>
              </button>
            </li>
          ))}
        </ul>
      )}

      <ul className="max-h-48 divide-y divide-[var(--line)] overflow-y-auto rounded-lg border border-[var(--line)]">
        {results.map((p) => (
          <li key={p.id}>
            <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-[var(--panel-2)]">
              <input
                type="checkbox"
                checked={isPicked(p.id)}
                disabled={!isPicked(p.id) && picked.length >= MAX_PICKED}
                onChange={() => toggle(p)}
                className="h-4 w-4 accent-[var(--ink)]"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-[var(--ink)]">{p.name}</span>
                {p.college && (
                  <span className="block truncate text-[11.5px] text-[var(--ink-2)]">{p.college}</span>
                )}
              </span>
            </label>
          </li>
        ))}
        {debounced.length >= 2 && results.length === 0 && (
          <li className="px-3 py-3 text-[12.5px] text-[var(--ink-2)]">No one found.</li>
        )}
        {debounced.length < 2 && (
          <li className="px-3 py-3 text-[12.5px] text-[var(--ink-2)]">Type at least two letters.</li>
        )}
      </ul>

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

      <Button type="submit" disabled={!ready || start.isPending}>
        {group ? 'Start group' : 'Start chat'}
      </Button>
    </form>
  );
}

export function NewChatDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (threadId: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="napp bg-[var(--panel)] text-[var(--ink)]">
        <DialogHeader>
          <DialogTitle>New chat</DialogTitle>
          <DialogDescription>Pick one person for a direct chat, or several for a group.</DialogDescription>
        </DialogHeader>
        <NewChatForm
          onCreated={(id) => {
            onOpenChange(false);
            onCreated(id);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
