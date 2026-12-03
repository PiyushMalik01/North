'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MessageSquare } from 'lucide-react';
import { toast } from 'sonner';
import { useLeaveThread, useMe } from '@/lib/huddle/hooks';
import type { ThreadDTO } from '@/lib/huddle/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { HubBoard } from './HubBoard';
import { HubMembers } from './HubMembers';

/** One hub: its board, its chat link, its members, and the way out. */
export function HubDetail({ thread, onBack }: { thread: ThreadDTO; onBack: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const leave = useLeaveThread(thread.id);
  const meId = useMe().data?.id;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button type="button" variant="ghost" size="sm" onClick={onBack} aria-label="Back to your hubs">
          <ArrowLeft size={16} />
        </Button>
        <h2 className="min-w-0 flex-1 truncate text-[18px] font-extrabold text-[var(--ink)]">{thread.title}</h2>
        <Button
          nativeButton={false}
          size="sm"
          render={<Link href={`/huddle/chat?thread=${thread.id}`} />}
        >
          <MessageSquare size={14} /> Open chat
        </Button>
      </div>

      <HubBoard threadId={thread.id} />
      <HubMembers threadId={thread.id} meId={meId} />

      <div>
        <Button type="button" variant="outline" size="sm" onClick={() => setConfirm(true)}>
          Leave hub
        </Button>
      </div>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="napp bg-[var(--panel)] text-[var(--ink)]">
          <DialogHeader>
            <DialogTitle>Leave this hub?</DialogTitle>
            <DialogDescription>
              You will stop seeing the board and the chat. If you own it, the longest-standing member takes over.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Stay
            </Button>
            <Button
              disabled={leave.isPending}
              onClick={() =>
                leave.mutate(undefined, {
                  onSuccess: () => {
                    setConfirm(false);
                    onBack();
                  },
                  onError: (err) => toast.error(err.message),
                })
              }
            >
              Leave hub
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
