'use client';

import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useBlocks, useMe, useMessages, useSendMessage, useSetBlock, flattenMessages } from '@/lib/huddle/hooks';
import type { ThreadDTO } from '@/lib/huddle/types';
import { apiPost } from '@/lib/huddle/client';
import { useThreadStream } from '@/lib/huddle/useThreadStream';
import { MessageList } from './MessageList';
import { Composer } from './Composer';
import { Avatar } from '../Avatar';
import { ConversationMenu } from './ConversationMenu';

export function Conversation({
  thread,
  onBack,
}: {
  thread: ThreadDTO;
  onBack: () => void;
}) {
  const { id: threadId, title } = thread;
  const blocked = !!useBlocks().data?.some((b) => b.id === thread.otherUserId);
  const setBlock = useSetBlock();
  const { data: me } = useMe();
  const live = useThreadStream(threadId);
  const mq = useMessages(threadId, live);
  const messages = flattenMessages(mq.data);
  const send = useSendMessage(threadId, me);

  // Mark the thread read once the latest (confirmed) message arrives.
  const last = messages[messages.length - 1];
  const lastId = last && !last.pending ? last.id : null;
  useEffect(() => {
    if (lastId) {
      apiPost(`/api/huddle/threads/${threadId}/read`, { messageId: lastId }).catch(() => {});
    }
  }, [threadId, lastId]);

  return (
    <div className="flex h-full flex-col">
      <header
        className="flex items-center gap-3 border-b px-4 py-3"
        style={{ borderColor: 'var(--scene-card-border)' }}
      >
        <button type="button" onClick={onBack} aria-label="Back" className="md:hidden">
          <ArrowLeft size={18} className="text-[var(--text-secondary)]" />
        </button>
        <Avatar name={title} size={32} />
        <span className="min-w-0 truncate font-semibold text-[var(--text-primary)]">{title}</span>
        <ConversationMenu thread={thread} blocked={blocked} onLeft={onBack} />
      </header>

      {mq.isLoading ? (
        <div className="flex flex-1 items-center justify-center text-sm text-[var(--text-muted)]">loading…</div>
      ) : (
        <MessageList
          messages={messages}
          myId={me?.id ?? ''}
          hasOlder={!!mq.hasNextPage}
          loadingOlder={mq.isFetchingNextPage}
          onLoadOlder={() => mq.fetchNextPage()}
        />
      )}

      {blocked ? (
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--scene-card-border)] px-4 py-3 text-sm text-[var(--text-muted)]"
        >
          <span>Messages are off. You blocked this person.</span>
          <button
            type="button"
            onClick={() =>
              setBlock.mutate(
                { userId: thread.otherUserId ?? '', block: false },
                { onError: (err) => toast.error(err.message) },
              )
            }
            className="rounded-full border border-[var(--scene-card-border)] px-3 py-1 font-semibold text-[var(--text-primary)] hover:bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--text-primary)]"
          >
            Unblock
          </button>
        </div>
      ) : (
        <Composer
          onSend={(body, cid) =>
            send.mutateAsync({ body, cid }).catch((err: Error) => {
              toast.error(err.message);
              throw err;
            })
          }
        />
      )}
    </div>
  );
}
