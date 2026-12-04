'use client';

import { useState } from 'react';
import { Settings } from 'lucide-react';
import { toast } from 'sonner';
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
import { useMe } from '@/lib/huddle/hooks';
import { useArchiveCommunity, useUpdateCommunity, type CommunityEdit } from '@/lib/huddle/communityHooks';
import type { CommunityDetailDTO } from '@/lib/huddle/types';
import { VisibilityPicker } from './VisibilityPicker';
import { InviteLink } from './InviteLink';

/** The owner's settings: name, description, who can join, the invite link, and archiving. */
export function CommunitySettings({ community, onArchived }: { community: CommunityDetailDTO; onArchived: () => void }) {
  const { data: me } = useMe();
  const update = useUpdateCommunity(community.slug);
  const archive = useArchiveCommunity(community.slug);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(community.description);
  const [visibility, setVisibility] = useState(community.visibility);
  const [confirmArchive, setConfirmArchive] = useState(false);

  function reset(next: boolean) {
    setOpen(next);
    if (next) {
      setName(community.name);
      setDescription(community.description);
      setVisibility(community.visibility);
      setConfirmArchive(false);
      update.reset();
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    const edit: CommunityEdit = {};
    if (name.trim() !== community.name) edit.name = name.trim();
    if (description.trim() !== community.description) edit.description = description.trim();
    if (visibility !== community.visibility) edit.visibility = visibility;
    if (Object.keys(edit).length === 0) return setOpen(false);
    update.mutate(edit, {
      onSuccess: () => {
        toast.success('Community updated');
        setOpen(false);
      },
    });
  }

  function doArchive() {
    archive.mutate(undefined, {
      onSuccess: () => {
        toast.success(`Archived ${community.name}`);
        setOpen(false);
        onArchived();
      },
      onError: (err) => toast.error(err.message),
    });
  }

  const ready = name.trim().length >= 3 && description.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" className="gap-1.5">
            <Settings size={14} aria-hidden /> Settings
          </Button>
        }
      />
      <DialogContent className="napp w-[85vw] max-w-4xl p-6 sm:max-w-4xl">
        <form onSubmit={save} className="grid gap-6">
          <DialogHeader>
            <DialogTitle>Community settings</DialogTitle>
            <DialogDescription>Links to this community keep working when you rename it.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-1.5">
            <Label htmlFor="settings-name">Name</Label>
            <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} autoComplete="off" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="settings-description">Description</Label>
            <Textarea id="settings-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} rows={3} />
          </div>
          <VisibilityPicker
            name="settings-visibility"
            value={visibility}
            onChange={setVisibility}
            college={me?.verifiedCollege ?? community.collegeName}
          />
          {visibility !== community.visibility && community.visibility === 'OPEN' && (
            <p className="text-xs text-[var(--text-secondary)]">
              Current members stay. Everyone else stops seeing the posts.
            </p>
          )}

          {community.visibility === 'PRIVATE' && community.inviteCode && visibility === 'PRIVATE' && (
            <InviteLink slug={community.slug} code={community.inviteCode} />
          )}

          {update.error && (
            <p role="alert" className="text-sm text-destructive">
              {update.error.message}
            </p>
          )}

          <DialogFooter className="flex-wrap items-center gap-3 sm:justify-between">
            {confirmArchive ? (
              <span className="flex flex-wrap items-center gap-2 text-sm text-[var(--text-secondary)]">
                Archive it? It leaves every list and takes no new posts.
                <Button type="button" variant="destructive" size="sm" onClick={doArchive} disabled={archive.isPending}>
                  {archive.isPending ? 'Archiving…' : 'Archive'}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setConfirmArchive(false)}>
                  Keep it
                </Button>
              </span>
            ) : (
              <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => setConfirmArchive(true)}>
                Archive community
              </Button>
            )}
            <Button type="submit" disabled={!ready || update.isPending}>
              {update.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
