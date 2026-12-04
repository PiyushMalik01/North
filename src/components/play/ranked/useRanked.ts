'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { RankedState } from '@/lib/play/ranked';
import { PlayError, playRequest } from '@/components/play/api';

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
  /** A quiet re-read failed: the last good state stays on screen. */
  const [refreshFailed, setRefreshFailed] = useState(false);
  const good = useRef<RankedState | null>(null);
  const latest = useRef(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** Read the set again. `quiet` keeps what is on screen until the reply lands. Resolves to the state read, or null. */
  const read = useCallback(async (quiet = false): Promise<RankedState | null> => {
    const call = ++latest.current;
    if (!quiet) setLoad({ status: 'loading' });
    setRefreshFailed(false);
    try {
      const ranked = await playRequest<RankedState>('/api/play/ranked');
      if (call !== latest.current || !alive.current) return null;
      good.current = ranked;
      setLoad({ status: 'ready', ranked });
      return ranked;
    } catch (error) {
      if (call !== latest.current || !alive.current) return null;
      if (quiet && good.current) setRefreshFailed(true);
      else setLoad({ status: 'failed', error: error as PlayError });
      return null;
    }
  }, []);

  useEffect(() => {
    void read();
  }, [read]);

  const start = useCallback(async (predicted: number) => {
    const call = ++latest.current;
    setStarting(true);
    setStartError(null);
    try {
      const ranked = await playRequest<RankedState>('/api/play/ranked', { predicted });
      if (call === latest.current && alive.current) {
        good.current = ranked;
        setLoad({ status: 'ready', ranked });
      }
    } catch (e) {
      if (call === latest.current && alive.current) setStartError(e as PlayError);
    } finally {
      if (call === latest.current && alive.current) setStarting(false);
    }
  }, []);

  /** The set refused an answer: read it first, then say what is true from what the read returns. */
  const stale = useCallback(() => {
    const before = good.current?.week;
    void read(true).then((now) => {
      if (!now) return;
      if (now.week !== before) setNote('A new week has started.');
      else setNote(now.state === 'done' ? 'This set is already finished.' : null);
    });
  }, [read]);

  return { load, read, start, starting, startError, note, stale, refreshFailed };
}
