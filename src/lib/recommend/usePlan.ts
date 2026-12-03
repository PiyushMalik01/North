'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { messageFrom } from '@/lib/platform/sync';
import type { Plan } from './plan';

/** Plain fetch of the roadmap; `saveHours` stores the weekly hours, then reloads it. */
export function usePlan() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const read = useCallback(async () => {
    const res = await fetch('/api/recommendations/plan');
    return res.ok ? ((await res.json()) as Plan) : null;
  }, []);

  useEffect(() => {
    let live = true;
    read()
      .then((body) => live && body && setPlan(body))
      .catch(() => undefined)
      .finally(() => live && setLoaded(true));
    return () => {
      live = false;
    };
  }, [read]);

  const saveHours = useCallback(
    async (weeklyHours: number) => {
      setSaving(true);
      let saved = false;
      try {
        const res = await fetch('/api/profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ weeklyHours }),
        });
        if (!res.ok) return toast.error(await messageFrom(res, 'Could not save your hours'));
        saved = true;
        const next = await read();
        if (!next) return toast.error('Saved, but could not refresh your plan');
        setPlan(next);
      } catch {
        toast.error(saved ? 'Saved, but could not refresh your plan' : 'Could not reach the server');
      } finally {
        setSaving(false);
      }
    },
    [read]
  );

  return { plan, loaded, saving, saveHours };
}
