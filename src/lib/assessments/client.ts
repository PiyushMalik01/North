'use client';

import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/constants';
import { PerchError, describe, perchRequest, useLoad } from '@/components/perch/api';
import type { AttemptDTO, BossEntry } from '@/lib/assessments/types';

/** The sentence for a failed start. The server's own words for 409 (cooldown, locked, not ready), a plain one for the rest. */
export function startFault(error: unknown): string {
  if (error instanceof PerchError && error.status === 429) {
    return 'You have started a lot of sittings in the last hour. Try again later.';
  }
  return describe(error, 'start this sitting');
}

/**
 * Start a mock, sprint or boss and go to its runner. One request at a time: a
 * second press while one is out does nothing, and after a success the button
 * stays off while the page changes. `onConflict` runs on 409 so the list can
 * be read again (another tab may have started it, or the cooldown moved).
 */
export function useStartSitting(onConflict?: () => void) {
  const router = useRouter();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(
    async (url: string, body: unknown, query = '') => {
      if (running.current) return;
      running.current = true;
      setBusy(true);
      setError(null);
      try {
        const { attempt } = await perchRequest<{ attempt: AttemptDTO }>(url, { method: 'POST', body });
        router.push(`${ROUTES.CHART_MOCK_ATTEMPT}/${encodeURIComponent(attempt.id)}${query}`);
      } catch (e) {
        setError(startFault(e));
        if (e instanceof PerchError && e.status === 409) onConflict?.();
        running.current = false;
        setBusy(false);
      }
    },
    [router, onConflict]
  );
  return { start, busy, error };
}

/** The learner's bosses, one per branch that has one. A failed read just means no boss rows. */
export function useBosses() {
  const { data, reload } = useLoad<{ bosses: BossEntry[] }>('/api/boss');
  return { bosses: data?.bosses ?? [], reload };
}
