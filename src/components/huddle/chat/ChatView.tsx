'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { ThreadDTO } from '@/lib/huddle/types';
import { useThreads } from '@/lib/huddle/hooks';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { ThreadList } from './ThreadList';
import { Conversation } from './Conversation';
import { NewChatDialog } from './NewChatDialog';

/**
 * Two-pane chat: thread list plus conversation, single-pane with a back button
 * on mobile.
 *
 * The height used to be `100dvh - 3.5rem`, sized against a topbar that has been
 * gone for a while, so the pane always overflowed the shell's own scroller. It
 * now fills the space it is actually given.
 */
export function ChatView() {
  const [selected, setSelected] = useState<string | null>(useSearchParams().get('thread'));
  const [creating, setCreating] = useState(false);
  const { data: threads } = useThreads();
  const found = threads?.find((t) => t.id === selected) ?? null;
  // Blocking drops a direct chat from the list; keep it open so it can be unblocked.
  const [seen, setSeen] = useState<ThreadDTO | null>(null);
  if (found && found !== seen) setSeen(found);
  const current = found ?? (seen?.id === selected ? seen : null);

  return (
    <div className="flex h-full min-h-[520px] flex-col pb-5">
      <PageHeader
        zone="huddle"
        title="Chat"
        lead="Direct and group messages with people you learn alongside. Only the people in a thread can read it."
      />
      <ZoneTabs />

      <div
        className="flex min-h-0 flex-1 overflow-hidden rounded-[24px]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <div
          className={cn('w-full md:w-80', selected && 'hidden md:block')}
          style={{ borderRight: '1px solid var(--line)' }}
        >
          <ThreadList selectedId={selected} onSelect={setSelected} onNew={() => setCreating(true)} />
        </div>

        <div className={cn('min-w-0 flex-1', !selected && 'hidden md:flex')}>
          {selected && current ? (
            <Conversation key={selected} thread={current} onBack={() => setSelected(null)} />
          ) : (
            <div className="hidden h-full w-full flex-col items-center justify-center gap-1 px-6 text-center md:flex">
              <p className="text-[14px] font-bold text-[var(--ink)]">No conversation open</p>
              <p className="max-w-[36ch] text-[12.5px] text-[var(--ink-2)]">
                Pick a thread on the left to read it. Messages send in real time.
              </p>
            </div>
          )}
        </div>
      </div>
      <NewChatDialog open={creating} onOpenChange={setCreating} onCreated={setSelected} />
    </div>
  );
}
