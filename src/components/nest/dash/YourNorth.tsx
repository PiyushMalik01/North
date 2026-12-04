'use client';

import { useCallback, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { RegionMosaic } from '@/components/shared/mosaic/RegionMosaic';
import type { RegionPainter } from '@/components/shared/mosaic/regionEngine';
import type { Snapshot } from '@/lib/dashboard/metrics';
import { PASTEL } from '@/components/app/ui/palette';
import { NorthRegions } from './NorthRegions';
import { useNorthMoments, type MomentKind } from './useNorthMoments';
import {
  REGION_COUNT, REGION_HUES, NORTH_ALT, NORTH_FOCUS, NORTH_FOCUS_MOBILE, NORTH_IMAGE, NORTH_REGIONS, NORTH_STAR, stateOf,
} from './northConfig';

const subscribeNever = () => () => {};
const demoOn = () =>
  process.env.NODE_ENV === 'development' && new URLSearchParams(window.location.search).get('demo') === '1';
const demoOff = () => false;

interface YourNorthProps {
  snap: Snapshot & { status: string };
  active: string | null;
  onActive: (id: string | null) => void;
  /** The next-move card, set into the bottom of the frame. */
  children: ReactNode;
}

/**
 * "Your North": the learner's own painting in a gallery frame. Unearned cells
 * are cream paper; lessons fill cells in and each proven skill brings its
 * branch's region into focus. The next move hangs off the frame like a placard.
 */
export function YourNorth({ snap, active, onActive, children }: YourNorthProps) {
  const reduce = useReducedMotion() ?? false;
  const painterRef = useRef<RegionPainter | null>(null);
  const [ready, setReady] = useState(false);
  const [initial] = useState(() => stateOf(snap));
  const { demo } = useNorthMoments(snap, painterRef, ready, reduce);
  const showDemo = useSyncExternalStore(subscribeNever, demoOn, demoOff);
  const onReady = useCallback(() => setReady(true), []);

  return (
    <motion.section
      aria-label="Your North"
      initial={reduce ? false : { y: 14, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.45, delay: 0.05, ease: [0.21, 0.6, 0.35, 1] }}
      className="relative mt-5 rounded-[30px] border border-[var(--line)] bg-[var(--panel-2)] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_1px_2px_rgba(27,25,23,0.05),0_10px_20px_-12px_rgba(27,25,23,0.18),0_38px_60px_-36px_rgba(27,25,23,0.38)] sm:p-6"
    >
      {/* the fillet: a thin gold hairline and a white slip between matte and painting */}
      <div className="rounded-[18px] bg-[var(--panel)] p-1.5 shadow-[0_0_0_1px_color-mix(in_srgb,var(--c-yellow-d)_75%,transparent)]">
      <div className="relative aspect-[1.6/1] overflow-hidden rounded-[13px] bg-[var(--panel-2)] shadow-[inset_0_0_0_1px_var(--line-2)] sm:aspect-[3.4/1]">
        <RegionMosaic
          src={NORTH_IMAGE}
          alt={NORTH_ALT}
          regions={NORTH_REGIONS}
          focus={NORTH_FOCUS}
          mobileFocus={NORTH_FOCUS_MOBILE}
          origin={NORTH_STAR}
          initial={initial}
          painterRef={painterRef}
          onReady={onReady}
        />
        <NorthRegions branches={snap.status === 'ready' ? snap.branches : []} active={active} onActive={onActive} />
        {snap.status === 'ready' && snap.isNewcomer && (
          <div className="pointer-events-none absolute right-[5%] top-[12%] z-[1] max-w-[38%] text-right">
            <p className="text-[13px] font-extrabold leading-[1.25] text-[var(--ink)] sm:text-[17px]">
              Every journey starts with a single pixel.
            </p>
            <p className="mt-1 hidden text-[12.5px] leading-[1.45] text-[var(--ink-2)] sm:block">
              Finish a lesson and the first cells land here.
            </p>
          </div>
        )}
        {/* the mat's inner hairline sits over the painting, like a bevel */}
        <div className="pointer-events-none absolute inset-0 rounded-[13px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),inset_0_10px_24px_-14px_rgba(27,25,23,0.35)]" />
      </div>
      </div>

      {/* phones have no hover and no room for labels on the picture: the same areas as tappable chips */}
      {snap.status === 'ready' && (
        <ul className="mt-3 flex flex-wrap gap-1.5 sm:hidden">
          {snap.branches.slice(0, REGION_COUNT).map((b, i) => (
            <li key={b.id}>
              <button
                type="button"
                aria-pressed={active === b.id}
                onClick={() => onActive(active === b.id ? null : b.id)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--line-2)] bg-[var(--panel)] px-3 text-[12px] font-bold text-[var(--ink)] transition-transform active:scale-95 aria-pressed:border-[var(--c-yellow-d)] aria-pressed:bg-[var(--c-yellow)] aria-pressed:text-[#1B1917]"
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: PASTEL[REGION_HUES[i]].deco }} />
                {b.name}
                <span className="tabular-nums opacity-60">{b.done}/{b.total}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative z-[3] mt-3 px-1.5 sm:-mt-10 sm:px-5">{children}</div>

      <p className="px-2 pt-3.5 text-[14px] leading-[1.5] text-[var(--ink)] sm:px-3">
        <strong>Your skill map.</strong> Six areas, one per branch. Lessons fill it in; proving a skill (passing
        its test) brings its area into focus.
      </p>

      {showDemo && (
        <div className="absolute right-4 top-4 z-[4] flex items-center gap-1.5 rounded-full bg-[var(--canvas)] p-1 text-[11px] font-bold shadow-[0_6px_18px_-8px_rgba(27,25,23,0.45)]">
          <span className="px-2 text-[var(--ink-3)]">DEV demo</span>
          {(['lesson', 'skill', 'level'] as MomentKind[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => demo(k)}
              className="rounded-full bg-[var(--ink)] px-3 py-1 text-[var(--canvas)]"
            >
              {k}
            </button>
          ))}
        </div>
      )}
    </motion.section>
  );
}
