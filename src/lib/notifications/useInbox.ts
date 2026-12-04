'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { messageFrom } from '@/lib/platform/sync';
import type { InboxPayload } from './types';

export const INBOX_KEY = ['inbox'] as const;

async function getInbox(): Promise<InboxPayload | null> {
  try {
    const res = await fetch('/api/notifications', { cache: 'no-store' });
    return res.ok ? ((await res.json()) as InboxPayload) : null;
  } catch {
    return null;
  }
}

/**
 * The server inbox, shared through React Query so the ping screen and the
 * unread dot read one fetch. A failed request resolves to null, which the
 * screen shows as a failure, never as an empty inbox.
 */
export function useServerInbox() {
  return useQuery({
    queryKey: INBOX_KEY,
    queryFn: getInbox,
    staleTime: 30_000,
    refetchInterval: 120_000,
  });
}

/** Mark some entries read, or all of them. The server answers with the new inbox. */
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (target: string[] | 'all') => {
      const res = await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(target === 'all' ? { all: true } : { ids: target }),
      });
      if (!res.ok) throw new Error(await messageFrom(res, 'Could not mark that read.'));
      return (await res.json()) as InboxPayload;
    },
    onSuccess: (inbox) => qc.setQueryData(INBOX_KEY, inbox),
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not mark that read.'),
  });
}
