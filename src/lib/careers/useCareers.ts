'use client';

import { useQuery } from '@tanstack/react-query';
import type { CareersPayload } from './types';

async function getCareers(): Promise<CareersPayload | null> {
  try {
    const res = await fetch('/api/careers', { cache: 'no-store' });
    return res.ok ? ((await res.json()) as CareersPayload) : null;
  } catch {
    return null;
  }
}

/**
 * The careers dataset with the learner's match. Shared through React Query
 * so the three field pages and the header search read one fetch. A failed
 * request resolves to null, shown as a failure, never as an empty market.
 */
export function useCareers(enabled = true) {
  return useQuery({ queryKey: ['careers'], queryFn: getCareers, staleTime: 5 * 60_000, enabled });
}
