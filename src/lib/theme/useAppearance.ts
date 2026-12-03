'use client';

import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { APPEARANCE_KEY, applyAppearance, type Appearance } from './accents';

const KEY = ['appearance'];

/** Applies a choice now and remembers it for the no-flash script on the next load. */
function adopt(a: Appearance) {
  applyAppearance(a);
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(a));
  } catch {
    // Private mode: the profile still has it.
  }
}

export function useAppearance() {
  const query = useQuery<Appearance>({
    queryKey: KEY,
    queryFn: async () => {
      const res = await fetch('/api/profile/appearance');
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    },
    staleTime: 5 * 60_000,
  });
  useEffect(() => {
    if (query.data) adopt(query.data);
  }, [query.data]);
  return query;
}

export function useSaveAppearance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<Appearance>) => {
      const res = await fetch('/api/profile/appearance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error(String(res.status));
      return (await res.json()) as Appearance;
    },
    onMutate: (patch) => {
      const before = qc.getQueryData<Appearance>(KEY);
      if (before) {
        const next = { ...before, ...patch };
        qc.setQueryData(KEY, next);
        adopt(next);
      }
      return { before };
    },
    onError: (_e, _p, ctx) => {
      if (ctx?.before) {
        qc.setQueryData(KEY, ctx.before);
        adopt(ctx.before);
      }
      toast.error('Could not save that look. Nothing changed.');
    },
    onSuccess: (saved) => qc.setQueryData(KEY, saved),
  });
}
