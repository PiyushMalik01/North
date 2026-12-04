'use client';

import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatLeft, milestone, msLeft, type Clock } from '@/lib/papers/logic';

/**
 * Time left, worked out from the server's deadline each tick (never by counting down), so a sleeping
 * tab catches up and a wrong device clock changes nothing. Calls `onExpire` once when it reaches zero.
 */
export function Countdown({ clock, onExpire }: { clock: Clock; onExpire: () => void }) {
  const [now, setNow] = useState(() => performance.now());
  const fired = useRef(false);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  });

  useEffect(() => {
    const tick = () => setNow(performance.now());
    const t = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const left = msLeft(clock, now);
  useEffect(() => {
    if (left > 0 || fired.current) return;
    fired.current = true;
    expire.current();
  }, [left]);

  return (
    <div className="flex items-center gap-2">
      <Timer size={16} aria-hidden className="text-[var(--ink-2)]" />
      <span
        role="timer"
        aria-label="Time left"
        className={cn(
          'text-[20px] font-extrabold tabular-nums text-[var(--ink)]',
          left > 0 && left <= 300_000 && 'underline decoration-2 underline-offset-4'
        )}
      >
        {formatLeft(left)}
      </span>
      <span className="sr-only" role="status" aria-live="polite">
        {milestone(left)}
      </span>
    </div>
  );
}
