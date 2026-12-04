'use client';

/**
 * The ping inbox, merged from two honest sources.
 *
 * - Messages stored on the server (`/api/notifications`): reminders, notices
 *   created by `notify()`, and platform announcements. Read state is stored.
 * - The learner's own activity log, shown as "what you did". These are
 *   generated from real events and are always read: they record, not alert.
 *
 * Nothing here is a fixture. An empty account has an empty inbox.
 */
import { useMemo } from 'react';
import { relativeTime } from '@/lib/platform/activity';
import type { Ping, PingKind } from '@/data/platform/ping';
import { useActivityLog } from '@/lib/activity/useActivity';
import { useServerInbox } from '@/lib/notifications/useInbox';
import type { NotificationKindName } from '@/lib/notifications/types';

export interface InboxItem extends Ping {
  /** Generated from the learner's own activity. */
  personal: boolean;
  /** Sent by the platform to every learner. */
  announcement: boolean;
  /** Stored on the server, so it can be marked read there. */
  stored: boolean;
  link: string | null;
  /** Sort key, epoch milliseconds. */
  at: number;
}

const KIND: Record<NotificationKindName, PingKind> = {
  SYSTEM: 'system',
  SOCIAL: 'social',
  STREAK: 'streak',
  ACHIEVEMENT: 'achievement',
  EVENT: 'event',
  REMINDER: 'reminder',
};

export interface Inbox {
  items: InboxItem[];
  /** Unread count from the server, across every stored message, not only the ones listed. */
  unread: number;
  loading: boolean;
  /** The server inbox could not be read; the list holds activity only. */
  failed: boolean;
}

export function useInbox(): Inbox {
  const { events } = useActivityLog();
  const { data, isPending } = useServerInbox();

  return useMemo(() => {
    const stored: InboxItem[] = (data?.items ?? []).map((e) => {
      const at = Date.parse(e.at);
      return {
        id: e.id,
        kind: KIND[e.kind],
        title: e.title,
        body: e.body,
        ago: relativeTime(at),
        read: e.read,
        personal: false,
        announcement: e.source === 'announcement',
        stored: true,
        link: e.link,
        at,
      };
    });

    const activity: InboxItem[] = events.slice(0, 20).map((ev) => ({
      id: `ev-${ev.id}`,
      kind: ev.kind === 'prove' || ev.kind === 'node' ? 'achievement' : 'streak',
      title: ev.text,
      body:
        ev.xp > 0
          ? `${ev.xp} xp added to your total.`
          : 'Logged against today, so it counts towards your streak.',
      ago: relativeTime(ev.at),
      read: true,
      personal: true,
      announcement: false,
      stored: false,
      link: null,
      at: ev.at,
    }));

    return {
      items: [...stored, ...activity].sort((a, b) => b.at - a.at),
      unread: data?.unread ?? 0,
      loading: isPending,
      failed: !isPending && data == null,
    };
  }, [data, events, isPending]);
}
