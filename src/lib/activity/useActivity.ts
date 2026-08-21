'use client';

import { useEffect, useState } from 'react';
import type { ActivityResponse } from '@/app/api/activity/route';

export type { ActivityEntry, ActivityResponse } from '@/app/api/activity/route';

/** Fetch the signed-in user's own activity once per mount. */
export function useActivity(): { data: ActivityResponse | null; loading: boolean } {
  const [data, setData] = useState<ActivityResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/activity')
      .then((res) => (res.ok ? (res.json() as Promise<ActivityResponse>) : null))
      .then((body) => {
        if (!cancelled && body) setData(body);
      })
      .catch(() => {
        /* the caller renders an empty state */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { data, loading };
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
        ? `Finished onboarding — read as ${d.personalityType}`
        : 'Finished onboarding';
    default:
      return action.replace(/\./g, ' ').replace(/_/g, ' ');
  }
}
