'use client';

import { useEffect, useState } from 'react';
import { secondsLeft } from './deadline';

/**
 * Whole seconds left, worked out from when the server started the clock and
 * corrected by `offsetMs` (server time minus device time), so a refresh shows
 * the same time and a wrong device clock changes nothing. Null when untimed.
 */
export function useCountdown(
  startedAt: string,
  limitSec: number | null,
  offsetMs: number
): number | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (limitSec === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [limitSec]);

  return limitSec === null ? null : secondsLeft(startedAt, limitSec, offsetMs, now);
}
