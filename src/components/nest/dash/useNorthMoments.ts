'use client';

import { useCallback, useEffect, useRef, type MutableRefObject } from 'react';
import { useSession } from 'next-auth/react';
import { gsap } from '@/lib/gsap';
import type { RegionPainter } from '@/components/shared/mosaic/regionEngine';
import type { Snapshot } from '@/lib/dashboard/metrics';
import { cellFor, regionOf, targetsOf } from './northConfig';

/** What the painting last showed this learner, kept so a lesson done elsewhere lands as a moment on return. */
interface Seen {
  xp: number;
  lessons: number;
  level: number;
  done: Record<string, number>;
}

export type MomentKind = 'lesson' | 'skill' | 'level';

const seenOf = (snap: Snapshot): Seen => ({
  xp: snap.xp,
  lessons: snap.materials.done,
  level: snap.level,
  done: Object.fromEntries(snap.branches.map((b) => [b.id, b.done])),
});

function readSeen(key: string): Seen | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Seen) : null;
  } catch {
    return null;
  }
}

function writeSeen(key: string, s: Seen) {
  try {
    window.localStorage.setItem(key, JSON.stringify(s));
  } catch {
    // Private mode: the moment simply will not replay.
  }
}

interface Play {
  from: { cells: number[]; fill: number };
  to: { cells: number[]; fill: number };
  lesson: boolean;
  proven: number[];
  level: boolean;
}

/**
 * Drives the painting's moments from real changes in the learner's data: a
 * lesson drops new cells in, a proven skill resolves its region with a gold
 * sweep, a level-up resolves the whole picture for a breath and lets it go.
 * Reduced motion jumps straight to the final state.
 */
export function useNorthMoments(
  snap: Snapshot & { status: string },
  painterRef: MutableRefObject<RegionPainter | null>,
  ready: boolean,
  reduced: boolean,
) {
  const userId = useSession().data?.user?.id ?? 'anon';
  const key = `north-seen:${userId}`;
  const shown = useRef<Seen | null>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const latest = useRef(snap);
  useEffect(() => { latest.current = snap; });

  const settle = useCallback(() => {
    const p = painterRef.current;
    if (!p) return;
    const t = targetsOf(latest.current);
    Object.assign(p.state, { fill: t.fill, resolve: 0, shimmer: 0 });
    t.cells.forEach((c, i) => { p.state.cells[i] = c; p.state.sweep[i] = -1; });
    p.invalidate();
  }, [painterRef]);

  const play = useCallback((m: Play) => {
    const p = painterRef.current;
    if (!p) return;
    tl.current?.kill();
    const s = p.state;
    m.from.cells.forEach((c, i) => { s.cells[i] = c; });
    s.fill = m.from.fill;
    p.invalidate();
    const t = gsap.timeline({ onUpdate: () => p.invalidate(), onComplete: settle });
    let end = 0;
    if (m.lesson) {
      t.to(s, { fill: m.to.fill, duration: 1.3, ease: 'power2.out' }, 0);
      t.to(s, { shimmer: 1, duration: 0.25, ease: 'power1.out' }, 0);
      t.to(s, { shimmer: 0, duration: 1, ease: 'power1.in' }, 0.4);
      end = 1.4;
    }
    m.proven.forEach((r, n) => {
      const at = end * 0.4 + n * 0.35;
      t.to(s.cells, { [r]: m.to.cells[r], duration: 1.2, ease: 'power2.inOut' }, at);
      t.fromTo(s.sweep, { [r]: 0 }, { [r]: 1, duration: 1.3, ease: 'power1.inOut' }, at);
      end = Math.max(end, at + 1.35);
    });
    if (m.level) {
      t.to(s, { resolve: 1, duration: 1, ease: 'power2.inOut' }, end + 0.1);
      t.to(s, { resolve: 0, duration: 1.5, ease: 'power2.inOut' }, '+=1');
    }
    tl.current = t;
  }, [painterRef, settle]);

  // Compare what is true now with what the painting last showed.
  useEffect(() => {
    if (!ready || snap.status !== 'ready') return;
    const now = seenOf(snap);
    const prev = shown.current ?? readSeen(key);
    shown.current = now;
    writeSeen(key, now);
    if (!prev || reduced) { settle(); return; }
    const idle = () => { if (!tl.current?.isActive()) settle(); };
    const lesson = now.lessons > prev.lessons || now.xp > prev.xp;
    const proven = snap.branches
      .map((b, i) => (b.done > (prev.done[b.id] ?? 0) ? regionOf(i) : -1))
      .filter((r, i, a) => r >= 0 && a.indexOf(r) === i);
    const level = now.level > prev.level;
    if (!lesson && !proven.length && !level) { idle(); return; }
    const t = targetsOf(snap);
    const before = targetsOf({
      ...snap,
      xp: prev.xp,
      branches: snap.branches.map((b) => ({ ...b, done: prev.done[b.id] ?? 0 })),
    });
    play({ from: before, to: t, lesson, proven, level });
  }, [ready, reduced, snap, key, play, settle]);

  useEffect(() => () => { tl.current?.kill(); }, []);

  /** Dev-only: replays a moment from a believable earlier state so every effect can be seen. */
  const demo = useCallback((kind: MomentKind) => {
    const s = latest.current;
    const to = targetsOf(s);
    const base = [...to.cells];
    const from = { fill: kind === 'lesson' ? to.fill * 0.55 : to.fill, cells: base };
    // A pretend proof: region 1 sharpens as if two more of its skills had been proven.
    if (kind === 'skill') to.cells = to.cells.map((c, i) => (i === 1 ? cellFor(2, 6) : c));
    if (reduced) { settle(); return; }
    play({ from, to, lesson: kind === 'lesson', proven: kind === 'skill' ? [1] : [], level: kind === 'level' });
  }, [play, settle, reduced]);

  return { demo };
}
