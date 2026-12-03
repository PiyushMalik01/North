'use client';

/**
 * Personal notifications, derived from what the learner actually did.
 *
 * The inbox used to ship a fixed list that told every account it was on a
 * seven-day streak and had earned a badge for binary search. These are built
 * from the activity log and the current progress, so an empty account has an
 * empty personal feed - which is the truth, and is a far better prompt than a
 * fake congratulation.
 */
import { useMemo } from 'react';
import { useProgressStore } from '@/store/progressStore';
import { relativeTime } from '@/lib/platform/activity';
import { pings as broadcasts, type Ping } from '@/data/platform/ping';
import { useActivityLog } from '@/lib/activity/useActivity';

export interface InboxItem extends Ping {
  /** Personal items are generated; broadcasts come from the platform. */
  personal: boolean;
  /** Sort key. Broadcasts keep their relative order after personal items. */
  at: number;
}

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

export function useInbox(): InboxItem[] {
  const { events } = useActivityLog();
  const streak = useProgressStore((s) => s.streakDays);

  return useMemo(() => {
    const items: InboxItem[] = [];

    for (const ev of events.slice(0, 20)) {
      items.push({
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
        at: ev.at,
      });
    }

    // A streak milestone is worth calling out once it is genuinely reached.
    const milestone = [...STREAK_MILESTONES].reverse().find((m) => streak >= m);
    if (milestone) {
      items.unshift({
        id: `streak-${milestone}`,
        kind: 'streak',
        title: `${milestone} days in a row`,
        body: `You have shown up ${streak} day${streak === 1 ? '' : 's'} running. Anything logged today holds it.`,
        ago: 'today',
        read: false,
        personal: true,
        // Ordered against the newest real event rather than the clock, so this
        // stays a pure render.
        at: (events[0]?.at ?? 0) + 1,
      });
    }

    const broadcastItems: InboxItem[] = broadcasts.map((p, i) => ({
      ...p,
      personal: false,
      // Broadcasts have no timestamp in the fixture; keep their authored order.
      at: -i,
    }));

    return [...items, ...broadcastItems];
  }, [events, streak]);
}
