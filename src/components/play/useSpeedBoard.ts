'use client';

import { useCallback, useEffect, useState } from 'react';
import type { SpeedRow } from '@/lib/play/speedboard';
import { PlayError, playRequest } from './api';

/** The friends board. Its own read: a failure here never touches the puzzle. */
export function useSpeedBoard() {
  const [rows, setRows] = useState<SpeedRow[] | null>(null);
  const [error, setError] = useState<PlayError | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let live = true;
    playRequest<{ rows: SpeedRow[] }>('/api/play/speedboard')
      .then((b) => live && (setRows(b.rows), setError(null)))
      .catch((e: unknown) => live && setError(e as PlayError));
    return () => {
      live = false;
    };
  }, [tries]);

  const retry = useCallback(() => {
    setError(null);
    setTries((n) => n + 1);
  }, []);

  return { rows, error: rows ? null : error, retry };
}
