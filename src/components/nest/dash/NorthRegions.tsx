'use client';

import { useEffect } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { Snapshot } from '@/lib/dashboard/metrics';
import { PASTEL } from '@/components/app/ui/palette';
import { NORTH_REGIONS, REGION_COUNT, REGION_HUES } from './northConfig';

interface NorthRegionsProps {
  branches: Snapshot['branches'];
  active: string | null;
  onActive: (id: string | null) => void;
}

/**
 * The painting's six regions as real, focusable targets laid over the canvas.
 * Hover or focus names the branch and says how many of its skills are proven;
 * the branch list in the rail does the same through the shared `active` id.
 */
export function NorthRegions({ branches, active, onActive }: NorthRegionsProps) {
  const shown = branches.slice(0, REGION_COUNT);
  useFirstTour(shown.map((b) => b.id).join('|'), onActive);

  return (
    <>
      {shown.map((b, i) => {
        const r = NORTH_REGIONS[i];
        return (
          <button
            key={b.id}
            type="button"
            aria-label={`${b.name}: ${b.done} of ${b.total} skills proven`}
            onMouseEnter={() => onActive(b.id)}
            onMouseLeave={() => onActive(null)}
            onFocus={() => onActive(b.id)}
            onBlur={() => onActive(null)}
            onClick={() => onActive(b.id)}
            className={cn(
              'absolute flex items-start justify-start rounded-[3px] p-1.5 text-left outline-none',
              'shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--ink)_18%,transparent)] transition-[box-shadow,background-color] duration-200',
              'focus-visible:shadow-[inset_0_0_0_2px_var(--c-yellow)]',
              active === b.id && 'bg-white/15 shadow-[inset_0_0_0_2px_var(--c-yellow)]',
              active && active !== b.id && 'bg-[color-mix(in_srgb,var(--ink)_28%,transparent)]',
            )}
            style={{
              left: `${r.x * 100}%`,
              top: `${r.y * 100}%`,
              width: `${r.w * 100}%`,
              height: `${r.h * 100}%`,
            }}
          >
            {/* always named: a first-time student must see there are areas here without hovering */}
            <span
              aria-hidden
              className={cn(
                'hidden max-w-full items-center gap-1.5 rounded-full bg-[var(--canvas)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] shadow-[0_6px_18px_-8px_rgba(27,25,23,0.45)] transition-transform duration-200 sm:inline-flex',
                active === b.id && 'scale-105',
              )}
            >
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: PASTEL[REGION_HUES[i]].deco }} />
              <span className="truncate">{b.name}</span>
              <span className="shrink-0 tabular-nums text-[var(--ink-2)]">{b.done}/{b.total}</span>
            </span>
          </button>
        );
      })}
    </>
  );
}

const TOUR_KEY = 'north-map-tour';

/** First visit only: light each area once, then rest. Reduced motion skips it. */
// shortcut: remembered per browser, not per account; move to the profile if shared devices matter.
function useFirstTour(ids: string, onActive: (id: string | null) => void) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!ids || reduce) return;
    try {
      if (localStorage.getItem(TOUR_KEY)) return;
    } catch {
      return;
    }
    const steps: (string | null)[] = [...ids.split('|'), null];
    const timers = steps.map((id, i) =>
      window.setTimeout(() => {
        onActive(id);
        if (id === null) localStorage.setItem(TOUR_KEY, '1');
      }, 900 + i * 700),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [ids, reduce, onActive]);
}
