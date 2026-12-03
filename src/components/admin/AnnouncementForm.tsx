'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { NOTIFICATION_KINDS, type NotificationKindName } from '@/lib/notifications/types';

export interface AnnouncementDraft {
  kind: NotificationKindName;
  title: string;
  body: string;
  link: string;
}

const EMPTY: AnnouncementDraft = { kind: 'SYSTEM', title: '', body: '', link: '' };

const LABEL: Record<NotificationKindName, string> = {
  SYSTEM: 'System',
  SOCIAL: 'Community',
  STREAK: 'Streak',
  ACHIEVEMENT: 'Progress',
  EVENT: 'Event',
  REMINDER: 'Reminder',
};

/** The compose form. Resolves `onSubmit` to true when the announcement was sent, then clears. */
export function AnnouncementForm({
  busy,
  onSubmit,
}: {
  busy: boolean;
  onSubmit: (draft: AnnouncementDraft) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<AnnouncementDraft>(EMPTY);
  const set = (patch: Partial<AnnouncementDraft>) => setDraft((d) => ({ ...d, ...patch }));

  return (
    <form
      className="space-y-6 rounded-lg border border-border bg-card p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onSubmit(draft)) setDraft(EMPTY);
      }}
    >
      <div className="grid gap-6 md:grid-cols-[1fr_200px]">
        <div className="space-y-2">
          <Label htmlFor="ann-title">Title</Label>
          <Input
            id="ann-title"
            required
            maxLength={140}
            value={draft.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="Mock interview sprint opens Friday"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="ann-kind">Kind</Label>
          <select
            id="ann-kind"
            value={draft.kind}
            onChange={(e) => set({ kind: e.target.value as NotificationKindName })}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {NOTIFICATION_KINDS.map((k) => (
              <option key={k} value={k}>
                {LABEL[k]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ann-body">Message</Label>
        <Textarea
          id="ann-body"
          rows={4}
          maxLength={2000}
          value={draft.body}
          onChange={(e) => set({ body: e.target.value })}
          placeholder="What students need to know, in plain words."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ann-link">Link (optional, an in-app path)</Label>
        <Input
          id="ann-link"
          value={draft.link}
          onChange={(e) => set({ link: e.target.value })}
          placeholder="/flare"
        />
      </div>

      <div className="flex items-center justify-between gap-4">
        <p className="text-xs text-muted-foreground">
          Sent at once to every learner&apos;s ping inbox. It cannot be edited, only withdrawn.
        </p>
        <Button type="submit" disabled={busy || !draft.title.trim()}>
          {busy ? 'Sending...' : 'Send to everyone'}
        </Button>
      </div>
    </form>
  );
}
