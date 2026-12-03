'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RankedState } from '@/lib/play/ranked';
import { PlayError, playRequest } from '../api';

export type RankedLoad =
  | { status: 'loading' }
  | { status: 'failed'; error: PlayError }
  | { status: 'ready'; ranked: RankedState };

/**
 * This week's Ranked Set, always as the server last said it. A reply that
 * arrives after a newer one was asked for is dropped (`latest` counts calls).
 */
export function useRanked() {
  const [load, setLoad] = useState<RankedLoad>({ status: 'loading' });
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<PlayError | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const latest = useRef(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** Read the set again. `quiet` keeps what is on screen until the reply lands. */
  const read = useCallback((quiet = false) => {
    const call = ++latest.current;
    if (!quiet) setLoad({ status: 'loading' });
    playRequest<RankedState>('/api/play/ranked')
      .then((ranked) => call === latest.current && alive.current && setLoad({ status: 'ready', ranked }))
      .catch((error: unknown) => call === latest.current && alive.current && setLoad({ status: 'failed', error: error as PlayError }));
  }, []);

  useEffect(() => read(), [read]);

  const start = useCallback(async (predicted: number) => {
    const call = ++latest.current;
    setStarting(true);
    setStartError(null);
    try {
      const ranked = await playRequest<RankedState>('/api/play/ranked', { predicted });
      if (call === latest.current && alive.current) setLoad({ status: 'ready', ranked });
    } catch (e) {
      if (call === latest.current && alive.current) setStartError(e as PlayError);
    } finally {
      if (call === latest.current && alive.current) setStarting(false);
    }
  }, []);

  /** The week ended mid-set, or the set moved on elsewhere: show where it stands now. */
  const stale = useCallback(() => {
    setNote('The week ended while you were playing. Here is where your set stands now.');
    read(true);
  }, [read]);

  return { load, read, start, starting, startError, note, stale };
}
