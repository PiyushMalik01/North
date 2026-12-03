'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DailyBugDTO } from '@/lib/play/dailybug';
import { PlayError, playRequest } from './api';
import { usePromptSlot } from './usePromptSlot';

const URL = '/api/play/dailybug';

/**
 * Today's bug and the one card that plays it. The read is the truth: after an answer, or a 409
 * (the IST day changed under an open page), it is read again. A reply that comes back after a
 * newer read never overwrites it, and leaving the page drops any reply.
 */
export function useDailyBug() {
  const [dto, setDto] = useState<DailyBugDTO | null>(null);
  const [loadError, setLoadError] = useState<PlayError | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const alive = useRef(true);
  const version = useRef(0);
  const shown = useRef<number | null>(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const read = useCallback(async () => {
    const seen = ++version.current;
    try {
      const got = await playRequest<DailyBugDTO>(URL);
      if (!alive.current || seen !== version.current) return;
      if (shown.current !== null && shown.current !== got.number) setNote('A new bug has started. Your pick was not counted.');
      shown.current = got.number;
      setDto(got);
      setLoadError(null);
    } catch (e) {
      if (alive.current && seen === version.current) setLoadError(e as PlayError);
    }
  }, []);

  useEffect(() => {
    void read();
  }, [read, tries]);

  const reload = useCallback(() => {
    setLoadError(null);
    setTries((n) => n + 1);
  }, []);

  const play = usePromptSlot(dto?.promptId, dto?.state === 'open', () => void read());
  const stale = play.slot?.error?.cause.status === 409;
  useEffect(() => {
    if (stale) void read();
  }, [stale, read]);

  return { dto, loadError, note, reload, play };
}
