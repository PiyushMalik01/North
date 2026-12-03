'use client';

import { useEffect, useRef, useState } from 'react';
import type { Lane } from '@/lib/play/types';
import { cn } from '@/lib/utils';
import { useCardKeys } from './hooks';
import { FOCUS, PRIMARY } from './parts';

export interface Call {
  id: string;
  label: string;
}
export type Lanes = Record<string, Lane>;

export const LANES: { id: Lane; label: string }[] = [
  { id: 'sync', label: 'Sync' },
  { id: 'microtask', label: 'Microtask' },
  { id: 'macrotask', label: 'Macrotask' },
];

/** How long a call falls before it lands; the server allows this much per call. */
const FALL_MS = 4000;

const LANE_BUTTON = cn(
  'flex h-56 min-w-0 items-end justify-center rounded-[12px] border border-[var(--line)] bg-[var(--panel-2)] pb-2 text-[12.5px] font-bold text-[var(--ink)]',
  'not-aria-disabled:hover:border-[var(--active)]',
  FOCUS
);

/** Calls fall one at a time toward three lanes. A call that lands unanswered is left out. */
export function FallingCalls({ calls, locked, onDone }: { calls: Call[]; locked: boolean; onDone: (lanes: Lanes) => void }) {
  const [at, setAt] = useState(0);
  const lanes = useRef<Lanes>({});
  const chip = useRef<HTMLDivElement>(null);
  const finished = at >= calls.length;

  useEffect(() => {
    if (finished || locked) return;
    const t0 = performance.now();
    let raf = 0;
    if (chip.current) chip.current.style.top = '0';
    const frame = () => {
      const p = Math.min(1, (performance.now() - t0) / FALL_MS);
      // One write per frame, straight to the element: the fall never re-renders the card.
      if (chip.current) chip.current.style.top = `calc(${p} * (100% - 3rem))`;
      if (p >= 1) setAt((n) => n + 1);
      else raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [at, finished, locked]);

  useEffect(() => {
    if (finished) onDone(lanes.current);
  }, [finished, onDone]);

  function pick(lane: Lane) {
    const call = calls[at];
    if (!call || locked) return;
    lanes.current[call.id] = lane;
    setAt(at + 1);
  }
  useCardKeys((e) => {
    const lane = LANES[Number(e.key) - 1];
    if (lane) pick(lane.id);
  });

  return (
    <div className="mt-3">
      {/* The one live region: each call is announced once, as it starts to fall. */}
      <p role="status" className="text-[13px] text-[var(--ink-2)]">
        {finished
          ? 'All calls have landed.'
          : `Call ${at + 1} of ${calls.length}: ${calls[at].label}. Pick its lane before it lands (keys 1, 2, 3).`}
      </p>
      <div className="relative mt-2">
        <div className="grid grid-cols-3 gap-2">
          {LANES.map((l, i) => (
            <button key={l.id} type="button" aria-disabled={finished || locked} onClick={() => pick(l.id)} className={LANE_BUTTON}>
              {l.label} ({i + 1})
            </button>
          ))}
        </div>
        {!finished && (
          <div
            ref={chip}
            aria-hidden
            className="pointer-events-none absolute inset-x-1 top-0 flex h-12 items-center justify-center overflow-hidden rounded-[10px] bg-[var(--active)] px-2 text-center font-mono text-[12.5px] font-bold text-[var(--active-fg)]"
          >
            <span className="truncate">{calls[at].label}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/** The calm layout: every call listed with a lane to choose, and a button to send. */
export function CallList({ calls, locked, onDone }: { calls: Call[]; locked: boolean; onDone: (lanes: Lanes) => void }) {
  const [lanes, setLanes] = useState<Lanes>({});
  const next = calls.find((c) => !lanes[c.id]);
  useCardKeys((e) => {
    const lane = LANES[Number(e.key) - 1];
    if (lane && next && !locked) setLanes({ ...lanes, [next.id]: lane.id });
  });

  return (
    <div className="mt-3">
      <p className="text-[13px] text-[var(--ink-2)]">Choose a lane for each call. The keys 1, 2, 3 fill the next empty one.</p>
      <ul className="mt-2 flex flex-col gap-2.5">
        {calls.map((c) => (
          <li key={c.id}>
            <div role="group" aria-label={c.label} className={cn('rounded-[12px] border p-2.5', next?.id === c.id ? 'border-[var(--active)]' : 'border-[var(--line)]')}>
              <p className="break-words font-mono text-[12.5px] font-bold text-[var(--ink)]">{c.label}</p>
              <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                {LANES.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={lanes[c.id] === l.id}
                    aria-disabled={locked}
                    onClick={() => !locked && setLanes({ ...lanes, [c.id]: l.id })}
                    className={cn(
                      'min-h-11 min-w-0 rounded-[10px] border px-1 text-[12px] font-bold',
                      lanes[c.id] === l.id ? 'border-[var(--active)] bg-[var(--active)] text-[var(--active-fg)]' : 'border-[var(--line)] bg-[var(--panel-2)] text-[var(--ink)]',
                      FOCUS
                    )}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" aria-disabled={locked} onClick={() => !locked && onDone(lanes)} className={cn(PRIMARY, 'mt-4')}>
        Check my answers
      </button>
    </div>
  );
}
