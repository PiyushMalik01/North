'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useCreateCommunity, useMe } from '@/lib/huddle/hooks';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { Visibility } from '@/lib/huddle/communityHooks';
import { VisibilityPicker } from './VisibilityPicker';

/** "New community". The typed input survives a server error. */
export function NewCommunity({ onCreated }: { onCreated: (slug: string) => void }) {
  const { data: me } = useMe();
  const create = useCreateCommunity();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [forCollege, setForCollege] = useState(false);
  const [visibility, setVisibility] = useState<Visibility>('OPEN');

  const ready = name.trim().length >= 3 && description.trim().length > 0;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || create.isPending) return;
    create.mutate(
      { name, description, forCollege: visibility === 'OPEN' && forCollege && !!me?.college, visibility },
      {
        onSuccess: (community) => {
          setName('');
          setDescription('');
          setForCollege(false);
          setVisibility('OPEN');
          setOpen(false);
          onCreated(community.slug);
        },
      }
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) create.reset();
      }}
    >
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="w-full justify-start gap-2">
            <Plus size={14} /> New community
          </Button>
        }
      />
      <DialogContent className="napp w-[85vw] max-w-4xl p-6 sm:max-w-4xl">
        <form onSubmit={submit} className="grid gap-6">
          <DialogHeader>
            <DialogTitle>New community</DialogTitle>
            <DialogDescription>You own it and join it. You can change the name, description and who can join later.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-1.5">
            <Label htmlFor="community-name">Name</Label>
            <Input
              id="community-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
              autoComplete="off"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="community-description">Description</Label>
            <Textarea
              id="community-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              rows={3}
            />
          </div>
          <VisibilityPicker value={visibility} onChange={setVisibility} college={me?.verifiedCollege ?? null} />
          {visibility === 'OPEN' && me?.college && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={forCollege}
                onChange={(e) => setForCollege(e.target.checked)}
                className="h-4 w-4 accent-[var(--text-primary)]"
              />
              Label it with my college ({me.college}). Anyone can still join.
            </label>
          )}

          {create.error && (
            <p role="alert" className="text-sm text-destructive">
              {create.error.message}
            </p>
          )}

          <DialogFooter>
            <Button type="submit" disabled={!ready || create.isPending}>
              {create.isPending ? 'Creating…' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
