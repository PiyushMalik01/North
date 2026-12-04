'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { qk } from './client';

/**
 * Listen for new messages in the open conversation. Returns true while the
 * stream is connected, so the message query can drop its fast polling.
 * EventSource reconnects by itself and resumes from the last event id.
 */
export function useThreadStream(threadId: string): boolean {
  const qc = useQueryClient();
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (typeof EventSource === 'undefined') return;
    const source = new EventSource(`/api/huddle/threads/${encodeURIComponent(threadId)}/stream`);
    const onReady = () => setLive(true);
    const onNew = () => {
      qc.invalidateQueries({ queryKey: qk.messages(threadId) });
      qc.invalidateQueries({ queryKey: qk.threads });
    };
    const onError = () => setLive(false);
    source.addEventListener('ready', onReady);
    source.addEventListener('new', onNew);
    source.addEventListener('error', onError);
    return () => {
      source.close();
      setLive(false);
    };
  }, [threadId, qc]);

  return live;
}
