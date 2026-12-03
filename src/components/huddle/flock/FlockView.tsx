'use client';

import { useState } from 'react';
import { Plus, Users } from 'lucide-react';
import { useThreads } from '@/lib/huddle/hooks';
import { timeAgo } from '@/lib/huddle/time';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Button } from '@/components/ui/button';
import { NewChatDialog } from '../chat/NewChatDialog';
import { HubDetail } from './HubDetail';

/** Hubs: study teams built on group chats, each with a shared progress board. */
export function FlockView() {
  const { data: threads, isLoading } = useThreads();
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const hubs = threads?.filter((t) => t.type === 'GROUP') ?? [];
  const open = hubs.find((h) => h.id === selected);

  return (
    <Page>
      <PageHeader
        zone="huddle"
        title="Your hubs"
        lead="A hub is a small study team: a group chat plus a board where each member can choose to share their week."
      />
      <ZoneTabs />

      {open ? (
        <HubDetail thread={open} onBack={() => setSelected(null)} />
      ) : (
        <>
          {hubs.length > 0 && (
            <div className="flex justify-end">
              <Button type="button" onClick={() => setCreating(true)}>
                <Plus size={15} /> New hub
              </Button>
            </div>
          )}

          {isLoading && <div className="h-28 animate-pulse rounded-[22px] bg-[var(--panel-2)]" />}

          {!isLoading && hubs.length === 0 && (
            <EmptyState
              icon={Users}
              hue="pink"
              title="No hubs yet"
              body="A hub is a study team of up to twelve people with its own chat and a weekly progress board. Everyone chooses whether to share."
              action={{ label: 'New hub', onClick: () => setCreating(true) }}
            />
          )}

          <ul className="grid gap-3.5 sm:grid-cols-2">
            {hubs.map((h) => (
              <li key={h.id}>
                <Panel interactive radius={24} padded={false}>
                  <button
                    type="button"
                    onClick={() => setSelected(h.id)}
                    className="block w-full rounded-[24px] p-[18px] text-left focus-visible:-outline-offset-2 focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
                  >
                    <span className="block truncate text-[14px] font-bold text-[var(--ink)]">{h.title}</span>
                    <span className="mt-1 block text-[11.5px] font-semibold text-[var(--ink-3)]">
                      {h.participants.length + 1} members · active {timeAgo(h.lastMessageAt)}
                    </span>
                  </button>
                </Panel>
              </li>
            ))}
          </ul>
        </>
      )}

      <NewChatDialog open={creating} onOpenChange={setCreating} groupOnly onCreated={setSelected} />
    </Page>
  );
}
