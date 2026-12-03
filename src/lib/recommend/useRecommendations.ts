'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { messageFrom } from '@/lib/platform/sync';
import type { RecommendationsPayload } from './service';

/** Plain fetch: only the dashboard card and the trace panel read this. */
export function useRecommendations() {
  const [data, setData] = useState<RecommendationsPayload | null>(null);

  useEffect(() => {
    let live = true;
    fetch('/api/recommendations')
      .then((res) => (res.ok ? (res.json() as Promise<RecommendationsPayload>) : null))
      .then((body) => live && body && setData(body))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

  const saveTrack = useCallback(async (nodeIds: string[]) => {
    try {
      const res = await fetch('/api/recommendations/track', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeIds }),
      });
      if (!res.ok) return toast.error(await messageFrom(res, 'Could not save your track'));
      setData((await res.json()) as RecommendationsPayload);
    } catch {
      toast.error('Could not reach the server');
    }
  }, []);

  return { data, saveTrack };
}
