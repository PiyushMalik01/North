'use client';

import { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { pingKinds, type PingKind } from '@/data/platform/ping';
import { useInbox, type InboxItem } from '@/lib/platform/notifications';
import { useMarkRead } from '@/lib/notifications/useInbox';
import { PingRail } from './PingRail';
import { PingRow } from './PingRow';

/**
 * ping - the inbox.
 *
 * Stored messages (reminders, notices and announcements) carry read state on
 * the server. "What you did" rows come from the activity log and are always
 * read: they record, they do not alert.
 */

type FilterTab = 'all' | 'unread' | 'you' | PingKind;

function matches(p: InboxItem, tab: FilterTab): boolean {
  if (tab === 'all') return true;
  if (tab === 'unread') return !p.read;
  if (tab === 'you') return p.personal;
  return p.kind === tab;
}

export default function PingView() {
  const inbox = useInbox();
  const markRead = useMarkRead();
  const [tab, setTab] = useState<FilterTab>('all');
  const { items } = inbox;

  const unreadListed = items.filter((p) => !p.read).length;
  const personalCount = items.filter((p) => p.personal).length;

  const options: PillOption[] = [
    { value: 'all', label: 'All', count: items.length },
    { value: 'unread', label: 'Unread', count: unreadListed },
    { value: 'you', label: 'What you did', count: personalCount },
    ...pingKinds
      .map((k) => ({
        value: k.id,
        label: k.label,
        count: items.filter((p) => p.kind === k.id).length,
      }))
      .filter((o) => o.count > 0),
  ];

  const visible = items.filter((p) => matches(p, tab));

  const open = (p: InboxItem) => {
    if (p.stored && !p.read) markRead.mutate([p.id]);
  };

  return (
    <Page
      rail={
        <PingRail
          personalCount={personalCount}
          unreadCount={inbox.unread}
          loading={inbox.loading}
        />
      }
    >
      <PageHeader
        zone="ping"
        title="Your inbox"
        lead="Everything North has to tell you: what you finished, what is coming up, and the occasional announcement."
        actions={
          inbox.unread > 0 ? (
            <button
              type="button"
              onClick={() => markRead.mutate('all')}
              disabled={markRead.isPending}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-bold transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-60"
              style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
            >
              <CheckCheck size={14} strokeWidth={2.3} aria-hidden />
              Mark all read
            </button>
          ) : undefined
        }
      />
      <ZoneTabs />

      <Pills
        options={options}
        value={tab}
        onChange={(v) => setTab(v as FilterTab)}
        layoutId="ping-filter"
        ariaLabel="Filter your inbox"
        className="mb-5"
      />

      {inbox.failed && (
        <p
          role="status"
          className="mb-4 rounded-[16px] px-4 py-3 text-[12.5px] font-semibold text-[var(--ink-2)]"
          style={{ background: 'var(--panel-2)' }}
        >
          Your messages could not be loaded just now. What you did is still listed below.
        </p>
      )}

      {inbox.loading && items.length === 0 ? (
        <ul className="flex flex-col gap-2.5" aria-busy="true" aria-label="Loading your inbox">
          {[0, 1, 2].map((i) => (
            <li
              key={i}
              className="h-[76px] animate-pulse rounded-[20px]"
              style={{ background: 'var(--panel-2)' }}
            />
          ))}
        </ul>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          hue="pink"
          title={
            tab === 'you'
              ? 'Nothing from you yet'
              : tab === 'all'
                ? 'Your inbox is empty'
                : 'Nothing here'
          }
          body={
            tab === 'you' || tab === 'all'
              ? 'Once you finish a lesson, pass an assessment or claim a quest, it shows up here. Reminders and announcements land here too.'
              : 'No messages match this filter. Switch to All to see everything.'
          }
          action={
            tab === 'you' || tab === 'all'
              ? { label: 'Find something to do', href: '/trace' }
              : undefined
          }
        />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {visible.map((p) => (
            <PingRow key={p.id} ping={p} onOpen={() => open(p)} />
          ))}
        </ul>
      )}
    </Page>
  );
}
