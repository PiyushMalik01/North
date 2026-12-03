'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Bell, CheckCheck, Flame, Users, Zap } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, inkAlpha, type PastelKey } from '@/components/app/ui/palette';
import { pingKinds, type PingKind } from '@/data/platform/ping';
import { useInbox, type InboxItem } from '@/lib/platform/notifications';
import { cn } from '@/lib/utils';

/**
 * ping - the inbox.
 *
 * Two kinds of message live here and they are labelled as such: things you did,
 * generated from your own activity, and announcements sent to everyone. Read
 * state is per-session, which is honest about what it is rather than pretending
 * to sync.
 */

const KIND_META: Record<PingKind, { icon: typeof Bell; hue: PastelKey }> = {
  system: { icon: Bell, hue: 'blue' },
  social: { icon: Users, hue: 'pink' },
  streak: { icon: Flame, hue: 'gold' },
  achievement: { icon: Award, hue: 'mint' },
  event: { icon: Zap, hue: 'purple' },
};

type FilterTab = 'all' | 'unread' | 'you' | PingKind;

export default function PingView() {
  const inbox = useInbox();
  const [readOverrides, setReadOverrides] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState<FilterTab>('all');

  const items = useMemo(
    () => inbox.map((p) => ({ ...p, read: readOverrides[p.id] ?? p.read })),
    [inbox, readOverrides],
  );

  const unreadCount = items.filter((p) => !p.read).length;
  const personalCount = items.filter((p) => p.personal).length;

  const markAllRead = () =>
    setReadOverrides(Object.fromEntries(items.map((p) => [p.id, true])));

  const options: PillOption[] = [
    { value: 'all', label: 'All', count: items.length },
    { value: 'unread', label: 'Unread', count: unreadCount },
    { value: 'you', label: 'What you did', count: personalCount },
    ...pingKinds
      .map((k) => ({
        value: k.id,
        label: k.label,
        count: items.filter((p) => p.kind === k.id).length,
      }))
      .filter((o) => o.count > 0),
  ];

  const visible = items.filter((p) => {
    if (tab === 'all') return true;
    if (tab === 'unread') return !p.read;
    if (tab === 'you') return p.personal;
    return p.kind === tab;
  });

  return (
    <Page rail={<PingRail personalCount={personalCount} unreadCount={unreadCount} />}>
      <PageHeader
        zone="ping"
        title="Your inbox"
        lead="Everything North has to tell you: what you finished, what is opening, and the occasional announcement."
        actions={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={markAllRead}
              className="flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[12.5px] font-bold transition-transform hover:scale-105"
              style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
            >
              <CheckCheck size={14} strokeWidth={2.3} />
              Mark all read
            </button>
          ) : undefined
        }
      />

      <Pills
        options={options}
        value={tab}
        onChange={(v) => setTab(v as FilterTab)}
        layoutId="ping-filter"
        ariaLabel="Filter your inbox"
        className="mb-5"
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={Bell}
          hue="pink"
          title={tab === 'you' ? 'Nothing from you yet' : 'Nothing here'}
          body={
            tab === 'you'
              ? 'Once you finish a lesson, pass an assessment or claim a quest, it shows up here with the XP it paid.'
              : 'No messages match this filter. Switch to All to see everything.'
          }
          action={tab === 'you' ? { label: 'Find something to do', href: '/trace' } : undefined}
        />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {visible.map((p) => (
            <PingRow
              key={p.id}
              ping={p}
              onRead={() => setReadOverrides((r) => ({ ...r, [p.id]: true }))}
            />
          ))}
        </ul>
      )}
    </Page>
  );
}

function PingRow({ ping, onRead }: { ping: InboxItem; onRead: () => void }) {
  const meta = KIND_META[ping.kind];
  const Icon = meta.icon;

  return (
    <motion.li
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <button
        type="button"
        onClick={onRead}
        className={cn(
          'flex w-full items-start gap-3 rounded-[20px] p-4 text-left transition-colors',
          !ping.read && 'hover:brightness-[0.99]',
        )}
        style={{
          background: 'var(--panel)',
          border: `1px solid ${ping.read ? 'var(--line)' : 'var(--line-2)'}`,
        }}
      >
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px]"
          style={{ background: PASTEL[meta.hue].fill, color: INK }}
        >
          <Icon size={17} strokeWidth={1.9} />
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className="text-[13.5px] font-bold text-[var(--ink)]"
              style={{ opacity: ping.read ? 0.75 : 1 }}
            >
              {ping.title}
            </span>
            {ping.personal && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{ background: 'var(--panel-2)', color: 'var(--ink-2)' }}
              >
                you
              </span>
            )}
            {!ping.read && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: PASTEL.pink.deco }} />
            )}
          </span>
          <span className="mt-1 block text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
            {ping.body}
          </span>
          <span className="mt-1.5 block text-[11px] font-semibold text-[var(--ink-3)]">
            {ping.ago}
          </span>
        </span>
      </button>
    </motion.li>
  );
}

function PingRail({
  personalCount,
  unreadCount,
}: {
  personalCount: number;
  unreadCount: number;
}) {
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.pink.fill, color: INK }}>
        <p
          className="text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Unread
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">{unreadCount}</p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          {personalCount === 0
            ? 'Nothing of your own here yet. Finish a lesson and it lands in this inbox.'
            : `${personalCount} of these are things you did.`}
        </p>
      </div>

      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">Where these come from</p>
        <ul className="mt-2.5 flex flex-col gap-2 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          <li>
            <span className="font-bold text-[var(--ink)]">Tagged “you”</span> - generated from your
            own activity log. Nothing else can create one.
          </li>
          <li>
            <span className="font-bold text-[var(--ink)]">Everything else</span> - announcements and
            event notices sent to every student on North.
          </li>
        </ul>
      </div>
    </>
  );
}
