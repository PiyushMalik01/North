'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ActivityDay, ActivityEntry, ActivityResponse } from '@/app/api/activity/route';
import { EMPTY_DAY, type ActivityEvent, type ActivityLog } from '@/lib/platform/activity';

export type { ActivityEntry, ActivityDay, ActivityResponse } from '@/app/api/activity/route';

async function getActivity(): Promise<ActivityResponse | null> {
  try {
    // A hung request ends like a network failure, so "loading" never lasts forever.
    const res = await fetch('/api/activity', { signal: AbortSignal.timeout(15_000) });
    return res.ok ? ((await res.json()) as ActivityResponse) : null;
  } catch {
    return null;
  }
}

const NO_DAYS: string[] = [];

/**
 * The signed-in user's activity.
 *
 * Shared through React Query so the dashboard, halo and the topbar all read one
 * fetch rather than three. A failed request resolves to null, which callers
 * render as an empty state; it never becomes a fabricated zero-filled week
 * presented as fact.
 */
function useActivityQuery() {
  return useQuery({
    queryKey: ['activity'],
    queryFn: getActivity,
    staleTime: 30_000,
  });
}

/** Whether the activity read is here, on its way, or not coming. */
export function useActivityStatus(): 'loading' | 'ready' | 'failed' {
  const { data, isPending } = useActivityQuery();
  return isPending ? 'loading' : data == null ? 'failed' : 'ready';
}

/** Which kind of thing an `ActivityLog.action` describes. */
export function kindOf(action: string): ActivityEvent['kind'] {
  if (action.startsWith('material.')) return 'material';
  if (action.startsWith('course.')) return 'course';
  if (action.startsWith('assessment.')) return 'prove';
  if (action.startsWith('quest.')) return 'quest';
  if (action.startsWith('node.')) return 'node';
  return 'xp';
}

/**
 * The server's activity, in the shape the dashboard was written against.
 *
 * `buildSnapshot` takes a per-day log and a newest-first event list. Both used
 * to be kept in localStorage and computed on the client, which meant the XP
 * chart and "time studied" were only ever as honest as the browser they were
 * read in. They now come from `/api/activity`, so the figures are the server's.
 */
export function useActivityLog(): {
  activity: ActivityLog;
  /** The server's IST day; null until it has answered, and after a failure. */
  today: string | null;
  /** Quests ever claimed. */
  questsClaimed: number;
  /** IST days a streak freeze covered, for the calendar. */
  frozen: string[];
  events: ActivityEvent[];
  loading: boolean;
  /** The request failed, so the empty log is not a real zero. */
  failed: boolean;
} {
  const { data, isPending } = useActivityQuery();

  const activity = useMemo<ActivityLog>(() => toActivityLog(data?.days ?? []), [data]);
  const events = useMemo<ActivityEvent[]>(() => toEvents(data?.trail ?? []), [data]);

  return {
    activity,
    events,
    today: data?.today ?? null,
    questsClaimed: data?.questsClaimed ?? 0,
    frozen: data?.frozen ?? NO_DAYS,
    loading: isPending,
    failed: !isPending && data == null,
  };
}

/** Fold the server's per-day rows into the log shape `buildSnapshot` expects. */
export function toActivityLog(days: ActivityDay[]): ActivityLog {
  const log: ActivityLog = {};
  for (const day of days) {
    // A day with nothing on it stays absent, so "days active" counts honestly.
    if (day.xp === 0 && day.minutes === 0 && day.materials === 0) continue;
    log[day.day] = {
      ...EMPTY_DAY,
      xp: day.xp,
      minutes: day.minutes,
      materials: day.materials,
      proves: day.proves,
      quests: day.quests,
    };
  }
  return log;
}

/** Turn the server's trail into the newest-first event list the trail renders. */
export function toEvents(trail: ActivityEntry[]): ActivityEvent[] {
  return trail.map((entry) => ({
    id: entry.id,
    kind: kindOf(entry.action),
    text: describeAction(entry.action, entry.details),
    xp: entry.xpEarned,
    at: new Date(entry.at).getTime(),
  }));
}

/** Turn an ActivityLog action into a sentence for the trail. */
export function describeAction(action: string, details: unknown): string {
  const d = (details ?? {}) as Record<string, unknown>;
  const title = typeof d.title === 'string' ? d.title : null;

  switch (action) {
    case 'course.completed':
      return title ? `Completed ${title}` : 'Completed a course';
    case 'material.completed':
      return 'Finished a piece of material';
    case 'material.uncompleted':
      return 'Un-marked a piece of material';
    case 'onboarding.completed':
      return typeof d.personalityType === 'string'
        ? `Finished onboarding - read as ${d.personalityType}`
        : 'Finished onboarding';
    default:
      return action.replace(/\./g, ' ').replace(/_/g, ' ');
  }
}
