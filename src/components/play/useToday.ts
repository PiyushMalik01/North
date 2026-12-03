'use client';

import { useCallback, useEffect, useState } from 'react';
import type { PlayToday } from '@/lib/play/types';
import { playRequest } from './api';

/** Today's play summary. `failed` is true until a load works, so callers show a dash, never a zero. */
export function useToday() {
  const [today, setToday] = useState<PlayToday | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let live = true;
    playRequest<PlayToday>('/api/play/today')
      .then((t) => live && (setToday(t), setFailed(false)))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [tries]);

  const retry = useCallback(() => {
    setFailed(false);
    setTries((n) => n + 1);
  }, []);

  return { today, failed: failed && !today, loading: !today && !failed, retry };
}
