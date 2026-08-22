'use client';

import { useEffect, useState } from 'react';
import type { DashboardResponse } from '@/app/api/dashboard/route';

export type { DashboardResponse } from '@/app/api/dashboard/route';

/** Fetch the signed-in user's dashboard summary once per mount. */
export function useDashboard(): { data: DashboardResponse | null; loading: boolean } {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/dashboard')
      .then((res) => (res.ok ? (res.json() as Promise<DashboardResponse>) : null))
      .then((body) => {
        if (!cancelled && body) setData(body);
      })
      .catch(() => {
        /* callers render a neutral empty state */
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
