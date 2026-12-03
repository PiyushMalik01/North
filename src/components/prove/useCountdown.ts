'use client';

import { useEffect, useState } from 'react';

/**
 * Whole seconds left, worked out from when the server started the clock, so a
 * refresh or a second tab shows the same time and a local timer cannot drift.
 * Null for an untimed section.
 * shortcut: it trusts this device's clock to match the server's within a second or two.
 */
export function useCountdown(startedAt: string, limitSec: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (limitSec === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [limitSec]);

  if (limitSec === null) return null;
  return Math.max(0, Math.ceil((new Date(startedAt).getTime() + limitSec * 1000 - now) / 1000));
}
