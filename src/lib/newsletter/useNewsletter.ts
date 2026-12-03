'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { LearnerNewsletter } from './types';

const KEY = ['newsletter'];

export function useNewsletter() {
  return useQuery<LearnerNewsletter>({
    queryKey: KEY,
    queryFn: async () => {
      const res = await fetch('/api/newsletter');
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    },
  });
}

export function useFollow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ nodeId, subscribed }: { nodeId: string; subscribed: boolean }) => {
      const res = await fetch('/api/newsletter/subscriptions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeId, subscribed }),
      });
      if (!res.ok) throw new Error(String(res.status));
    },
    onMutate: ({ nodeId, subscribed }) => {
      const before = qc.getQueryData<LearnerNewsletter>(KEY);
      if (before) {
        qc.setQueryData<LearnerNewsletter>(KEY, {
          ...before,
          skills: before.skills.map((s) => (s.nodeId === nodeId ? { ...s, subscribed } : s)),
        });
      }
      return { before };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.before) qc.setQueryData(KEY, ctx.before);
      toast.error('Could not change that. Try again.');
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: KEY }),
  });
}
