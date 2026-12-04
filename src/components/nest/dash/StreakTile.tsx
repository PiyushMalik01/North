'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Stat } from '@/components/app/ui/Stat';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import type { Snapshot } from '@/lib/dashboard/metrics';
import { useActivityStatus } from '@/lib/activity/useActivity';
import { Tile, useFigure } from './StatTile';

export function StreakTile({ snap }: { snap: Snapshot }) {
  const fig = useFigure();
  const figActivity = useFigure('activity');
  const logged = useActivityStatus() === 'ready';
  const reduce = useReducedMotion();
  const max = Math.max(1, ...snap.week.map((d) => d.day.xp));

  return (
    <Tile
      fill={PASTEL.gold.fill}
      title="Streak"
      hint="A day counts once you finish a lesson, pass an assessment or claim a quest. A freeze covers one missed day. You earn one for every 7 days of streak, up to 2 held at a time."
      glyph={
        <svg
          className="pointer-events-none absolute -right-8 -top-7 rotate-[18deg]"
          width="140"
          height="140"
          viewBox="0 0 100 100"
          fill={PASTEL.gold.deco}
          aria-hidden
        >
          <path d="M35 5 h30 v30 h30 v30 h-30 v30 h-30 v-30 h-30 v-30 h30 z" />
        </svg>
      }
    >
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <Stat
          value={fig(snap.streak)}
          unit={snap.streak === 1 ? 'day' : 'days'}
          label="Running now"
        />
        <Stat value={fig(snap.bestStreak)} unit="days" label="Your best" />
        <Stat value={figActivity(`${snap.weekActiveDays}/7`)} label="Days this week" />
      </div>

      {/* one bar per day of the last seven, today last */}
      <div className="mt-5 flex items-end justify-between gap-1.5">
        {snap.week.map(({ key, label, day }, i) => {
          const isToday = i === snap.week.length - 1;
          const active = logged && (day.xp > 0 || day.materials > 0);
          const h = active ? 16 + (day.xp / max) * 40 : 6;
          return (
            <div key={key} className="flex flex-1 flex-col items-center gap-2">
              <motion.span
                className="w-full max-w-[16px] rounded-full"
                style={{
                  background: active ? (isToday ? INK : PASTEL.gold.deco) : inkAlpha(0.12),
                  height: h,
                }}
                initial={reduce ? false : { height: 6 }}
                animate={{ height: h }}
                transition={{ type: 'spring', stiffness: 260, damping: 26, delay: i * 0.03 }}
                title={logged ? `${label} - ${day.xp} xp` : label}
              />
              <span
                className="text-[10px] font-bold"
                style={{ color: isToday ? INK : inkAlpha(0.45) }}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] font-medium" style={{ color: inkAlpha(0.5) }}>
        {!logged
          ? 'Your activity is not available yet.'
          : snap.activeToday
            ? 'Today is logged. The streak holds.'
            : 'Nothing logged today yet - bar height is XP earned.'}
      </p>
    </Tile>
  );
}

