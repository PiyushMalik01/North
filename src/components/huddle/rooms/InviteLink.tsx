'use client';

import { Copy, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { inviteLink, useUpdateCommunity } from '@/lib/huddle/communityHooks';

/** A private community's invite link: copy it, or replace it so the old one stops working. */
export function InviteLink({ slug, code }: { slug: string; code: string }) {
  const update = useUpdateCommunity(slug);
  const link = inviteLink(slug, code);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Invite link copied');
    } catch {
      toast.error('Could not copy. Select the link and copy it.');
    }
  }

  return (
    <div className="grid gap-2">
      <p className="text-sm font-medium text-[var(--text-primary)]">Invite link</p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          readOnly
          value={link}
          aria-label="Invite link"
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 rounded-lg border border-[var(--scene-card-border)] bg-transparent px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
        />
        <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={copy}>
          <Copy size={14} aria-hidden /> Copy
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5"
          disabled={update.isPending}
          onClick={() =>
            update.mutate({ rotateCode: true }, { onSuccess: () => toast.success('New link made. The old one no longer works.') })
          }
        >
          <RefreshCw size={14} aria-hidden /> New link
        </Button>
      </div>
      <p className="text-xs text-[var(--text-muted)]">Anyone with this link can join. Make a new one to shut the old one.</p>
    </div>
  );
}
