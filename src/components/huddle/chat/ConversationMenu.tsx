'use client';

import { useState } from 'react';
import { MoreVertical } from 'lucide-react';
import { toast } from 'sonner';
import { useLeaveThread, useSetBlock } from '@/lib/huddle/hooks';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function ConversationMenu({
  thread,
  blocked,
  onLeft,
}: {
  thread: ThreadDTO;
  blocked: boolean;
  onLeft: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const leave = useLeaveThread(thread.id);
  const setBlock = useSetBlock();
  const other = thread.otherUserId;

  const doLeave = () =>
    leave.mutate(undefined, {
      onSuccess: () => {
        setConfirm(false);
        onLeft();
      },
      onError: (err) => toast.error(err.message),
    });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Chat options"
          className="ml-auto grid h-8 w-8 place-items-center rounded-full text-[var(--text-secondary)] hover:bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
        >
          <MoreVertical size={16} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="napp w-40 bg-[var(--panel)] text-[var(--ink)]">
          {other && (
            <DropdownMenuItem
              onClick={() =>
                setBlock.mutate(
                  { userId: other, block: !blocked },
                  { onError: (err) => toast.error(err.message) },
                )
              }
            >
              {blocked ? 'Unblock' : 'Block'}
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => setConfirm(true)}>Leave chat</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="napp bg-[var(--panel)] text-[var(--ink)]">
          <DialogHeader>
            <DialogTitle>Leave this chat?</DialogTitle>
            <DialogDescription>
              {thread.type === 'GROUP'
                ? 'You will stop seeing this group. The others keep talking.'
                : 'You will stop seeing this conversation.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Stay
            </Button>
            <Button onClick={doLeave} disabled={leave.isPending}>
              Leave chat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
