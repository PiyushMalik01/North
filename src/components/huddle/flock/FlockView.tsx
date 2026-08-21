'use client';

import Link from 'next/link';
import { Users } from 'lucide-react';
import { useThreads } from '@/lib/huddle/hooks';
import { timeAgo } from '@/lib/huddle/time';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL } from '@/components/app/ui/palette';
import { Avatar } from '../Avatar';

/** flock — your crews (group threads). Tap one to jump into chat. */
export function FlockView() {
  const { data: threads, isLoading } = useThreads();
  const groups = threads?.filter((t) => t.type === 'GROUP') ?? [];

  return (
    <Page>
      <PageHeader
        zone="huddle"
        title="Your flock"
        lead="The small groups you learn with. A flock is just a group chat with a name — start one from any conversation."
      />
      <ZoneTabs />

      {isLoading && (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-[22px]"
              style={{ background: 'var(--panel-2)' }}
            />
          ))}
        </div>
      )}

      {!isLoading && groups.length === 0 && (
        <EmptyState
          icon={Users}
          hue="pink"
          title="No crews yet"
          body="A flock is a group chat with the people on your path. Head into chat and start one, or join a room and find people first."
          action={{ label: 'Open the rooms', href: '/huddle' }}
        />
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        {groups.map((g) => (
          <Link
            key={g.id}
            href="/huddle/chat"
            className="rounded-[22px] p-[18px] transition-transform hover:-translate-y-1"
            style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
          >
            <div className="mb-2.5 flex items-center gap-2.5">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
                style={{ background: PASTEL.pink.fill, color: INK }}
              >
                <Users size={17} strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold text-[var(--ink)]">{g.title}</p>
                <p className="text-[11.5px] font-semibold text-[var(--ink-3)]">
                  {g.participants.length + 1} members
                </p>
              </div>
            </div>
            <p className="truncate text-[12.5px] text-[var(--ink-2)]">
              {g.preview ?? 'No messages yet'}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex -space-x-2">
                {g.participants.slice(0, 4).map((p) => (
                  <Avatar key={p.id} name={p.name} size={22} />
                ))}
              </div>
              <span className="text-[11px] font-semibold text-[var(--ink-3)]">
                {timeAgo(g.lastMessageAt)}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </Page>
  );
}
