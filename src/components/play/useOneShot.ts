'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { OneShotDTO } from '@/lib/play/types';
import { PlayError, playRequest } from './api';

const URL = '/api/play/oneshot';
export const MAX_GUESS = 80;

/** What to tell the learner for a failed guess. */
function guessFault(status: number): string {
  switch (status) {
    case 0:
      return 'No answer from the server. Check your connection, then send your guess again.';
    case 401:
      return 'Your session ended. Sign in again to carry on.';
    case 429:
      return 'Too many guesses in a short time. Wait a moment, then send it again.';
    case 400:
      return 'The server did not accept that guess. Change it and try again.';
    default:
      return 'Something went wrong on our side. Send your guess again.';
  }
}

const announcement = (dto: OneShotDTO) => {
  const left = dto.maxTries - dto.tries;
  if (dto.state === 'solved') return `Right. Solved in ${dto.tries}.`;
  if (dto.state === 'failed') return 'Wrong. No guesses left.';
  return `Wrong. Hint ${dto.hints.length} is shown. ${left} ${left === 1 ? 'guess' : 'guesses'} left.`;
};

/**
 * Today's One-Shot. A guess is sent once at a time; a slow load that comes back
 * after a guess never overwrites it; leaving the page drops any reply.
 */
export function useOneShot() {
  const [dto, setDto] = useState<OneShotDTO | null>(null);
  const [loadError, setLoadError] = useState<PlayError | null>(null);
  const [fault, setFault] = useState<{ status: number; text: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [tries, setTries] = useState(0);
  const busy = useRef(false);
  const alive = useRef(true);
  const version = useRef(0);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const fetchToday = useCallback(async () => {
    const seen = version.current;
    try {
      const got = await playRequest<OneShotDTO>(URL);
      if (!alive.current || seen !== version.current) return null;
      setDto(got);
      setLoadError(null);
      return got;
    } catch (e) {
      if (alive.current && seen === version.current) setLoadError(e as PlayError);
      return null;
    }
  }, []);

  useEffect(() => {
    void fetchToday();
  }, [fetchToday, tries]);

  const reload = useCallback(() => {
    setLoadError(null);
    setTries((n) => n + 1);
  }, []);

  /** Resolves true when the guess was taken, so the caller can clear its field. */
  const guess = useCallback(
    async (text: string): Promise<boolean> => {
      if (busy.current || !dto) return false;
      const sent = dto.number;
      busy.current = true;
      setSending(true);
      setFault(null);
      try {
        const next = await playRequest<OneShotDTO>(URL, { guess: text.trim(), number: sent });
        version.current++;
        if (!alive.current) return true;
        setDto(next);
        setAnnounce(announcement(next));
        return true;
      } catch (e) {
        const error = e as PlayError;
        if (!alive.current) return false;
        if (error.status === 409) {
          // Already over (another tab, or a reply that never came): show the finished puzzle.
          version.current++;
          const now = await fetchToday();
          setFault({
            status: 409,
            text: now && now.number !== sent ? 'A new puzzle has started. Your guess was not counted.' : 'This puzzle was already finished. Here is the result.',
          });
          return true;
        }
        setFault({ status: error.status, text: guessFault(error.status) });
        return false;
      } finally {
        busy.current = false;
        if (alive.current) setSending(false);
      }
    },
    [fetchToday, dto]
  );

  return { dto, loadError, fault, sending, announce, guess, reload };
}
