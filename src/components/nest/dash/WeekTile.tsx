'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Stat } from '@/components/app/ui/Stat';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { formatMinutes, type Snapshot } from '@/lib/dashboard/metrics';
import { useActivityStatus } from '@/lib/activity/useActivity';
import { Tile, useFigure } from './StatTile';

function delta(now: number, before: number): { text: string; up: boolean } | null {
  if (before === 0) return now > 0 ? { text: 'first week of activity', up: true } : null;
  const change = Math.round(((now - before) / before) * 100);
  if (change === 0) return { text: 'same as last week', up: true };
  return { text: `${change > 0 ? '+' : ''}${change}% vs last week`, up: change > 0 };
}

export function WeekTile({ snap }: { snap: Snapshot }) {
  const fig = useFigure('activity');
  const logged = useActivityStatus() === 'ready';
  const reduce = useReducedMotion();
  const d = delta(snap.weekTotal.xp, snap.prevWeekTotal.xp);
  const points = snap.week.map((w) => w.day.xp);
  const max = Math.max(1, ...points);

  // A plain polyline over the same seven days, so the shape is readable
  // against the streak tile rather than being a decorative squiggle.
  const w = 300;
  const h = 56;
  const step = points.length > 1 ? w / (points.length - 1) : w;
  const coords = points.map((v, i) => [i * step, h - (v / max) * (h - 8) - 4] as const);
  const path = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const last = coords[coords.length - 1];

  return (
    <Tile
      fill={PASTEL.pink.fill}
      title="This week"
      hint="The last seven days, today included. Time studied is the total length of the lessons you ticked off."
      glyph={
        <svg
          className="pointer-events-none absolute -right-6 -top-8 rotate-[-10deg]"
          width="150"
          height="150"
          viewBox="0 0 100 100"
          fill={PASTEL.pink.deco}
          aria-hidden
        >
          <path d="M50 2 L60 30 L90 30 L66 48 L75 78 L50 60 L25 78 L34 48 L10 30 L40 30 Z" />
        </svg>
      }
    >
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <Stat value={fig(snap.weekTotal.xp)} unit="xp" label="Earned" />
        <Stat value={fig(snap.weekTotal.materials)} label="Lessons done" />
        <Stat value={fig(formatMinutes(snap.weekTotal.minutes))} label="Time studied" />
      </div>

      {logged && (
      <div className="relative mt-4">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[56px] w-full" fill="none" aria-hidden>
          <line x1="0" y1={h - 4} x2={w} y2={h - 4} stroke={inkAlpha(0.14)} strokeWidth="1" />
          <motion.path
            d={path}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduce ? undefined : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: 'easeOut', delay: 0.15 }}
          />
          {last && <circle cx={last[0]} cy={last[1]} r="4" fill={INK} />}
        </svg>
      </div>
      )}

      <p className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: inkAlpha(0.55) }}>
        {!logged ? (
          'Your activity is not available yet.'
        ) : d ? (
          <>
            {d.up && <ArrowUpRight size={12} strokeWidth={2.4} />}
            {d.text}
          </>
        ) : (
          'No activity in the last two weeks'
        )}
      </p>
    </Tile>
  );
}

