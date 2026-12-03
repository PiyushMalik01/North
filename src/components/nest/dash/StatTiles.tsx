'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Flame, Lock, Unlock } from 'lucide-react';
import { Stat } from '@/components/app/ui/Stat';
import { Meter } from '@/components/app/ui/Meter';
import { Explain } from '@/components/app/ui/Explain';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { formatMinutes, useLoadStatus, type Snapshot } from '@/lib/dashboard/metrics';
import { useActivityStatus } from '@/lib/activity/useActivity';

/**
 * The four dashboard tiles, each answering one question and nothing else:
 *
 *   consistency - am I showing up?        (streak)
 *   volume      - how much did I do?      (this week, vs last week)
 *   progress    - how far along am I?     (skill path)
 *   standing    - what have I earned?     (level)
 *
 * The old tiles were four hardcoded groups of three figures. Every number here
 * comes from the snapshot, and anything a first-time reader could misread
 * carries a one-sentence explanation.
 */
/** A figure, or a dash until the learner's progress has actually loaded. */
function useFigure(source: 'progress' | 'activity' = 'progress') {
  const progress = useLoadStatus() === 'ready';
  const activity = useActivityStatus() === 'ready';
  const ready = source === 'progress' ? progress : activity;
  return <T,>(value: T): T | '-' => (ready ? value : '-');
}

export function StatTiles({ snap }: { snap: Snapshot }) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <StreakTile snap={snap} />
      <WeekTile snap={snap} />
      <PathTile snap={snap} />
      <LevelTile snap={snap} />
    </div>
  );
}

function Tile({
  fill,
  title,
  hint,
  children,
  glyph,
}: {
  fill: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
  glyph?: React.ReactNode;
}) {
  return (
    <section
      className="relative flex flex-col overflow-hidden rounded-[24px] p-5"
      style={{ background: fill, color: INK }}
    >
      {glyph}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <h2 className="flex items-center gap-1.5 text-[17px] font-bold tracking-[-0.01em]">
          {title}
          {hint && <Explain text={hint} on="ink" />}
        </h2>
        {children}
      </div>
    </section>
  );
}

/* ── consistency ──────────────────────────────────────────────────────────── */

function StreakTile({ snap }: { snap: Snapshot }) {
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

/* ── volume ───────────────────────────────────────────────────────────────── */

function delta(now: number, before: number): { text: string; up: boolean } | null {
  if (before === 0) return now > 0 ? { text: 'first week of activity', up: true } : null;
  const change = Math.round(((now - before) / before) * 100);
  if (change === 0) return { text: 'same as last week', up: true };
  return { text: `${change > 0 ? '+' : ''}${change}% vs last week`, up: change > 0 };
}

function WeekTile({ snap }: { snap: Snapshot }) {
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

/* ── progress ─────────────────────────────────────────────────────────────── */

function PathTile({ snap }: { snap: Snapshot }) {
  const fig = useFigure();
  return (
    <Tile
      fill={PASTEL.mint.fill}
      title="Skill path"
      hint="Your skill tree has a fixed number of nodes. A node opens once every node it depends on is done, and closes out when you pass its assessment."
      glyph={
        <svg
          className="pointer-events-none absolute -right-4 -top-6 rotate-[8deg]"
          width="130"
          height="130"
          viewBox="0 0 100 100"
          fill={PASTEL.mint.deco}
          aria-hidden
        >
          <path d="M50 4 L92 50 L50 96 L8 50 Z" />
        </svg>
      }
    >
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <Stat value={fig(snap.nodes.done)} unit={`of ${fig(snap.nodes.total)}`} label="Skills proven" />
        <Stat value={fig(snap.nodes.available.length)} label="Open to you now" />
        <Stat value={fig(snap.branches.length)} label="Branches" />
      </div>

      <div className="mt-4">
        <Meter
          value={snap.nodes.pct}
          on="ink"
          label="Whole path"
          caption={fig(`${snap.nodes.pct}% complete`)}
        />
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: inkAlpha(0.62) }}>
        {snap.nextNode ? (
          <>
            <Unlock size={12} strokeWidth={2.3} />
            Next open skill: {snap.nextNode.name}
          </>
        ) : (
          <>
            <Lock size={12} strokeWidth={2.3} />
            Nothing open. Finish the lessons of a skill to unlock more
          </>
        )}
      </p>
      <Link
        href="/trace/map"
        className="mt-auto inline-flex w-fit items-center gap-1 pt-3 text-[12px] font-bold underline decoration-transparent underline-offset-2 transition-colors hover:decoration-current"
        style={{ color: INK }}
      >
        See the whole map
        <ArrowUpRight size={13} strokeWidth={2.4} />
      </Link>
    </Tile>
  );
}

/* ── standing ─────────────────────────────────────────────────────────────── */

function LevelTile({ snap }: { snap: Snapshot }) {
  const fig = useFigure();
  return (
    <Tile
      fill={PASTEL.blue.fill}
      title="Level"
      hint="Every 500 XP is one level. XP comes from lessons, assessments and quests - there is no way to earn it without finishing something."
      glyph={
        <svg
          className="pointer-events-none absolute -bottom-10 -right-7 rotate-[14deg]"
          width="150"
          height="150"
          viewBox="0 0 100 100"
          fill={PASTEL.blue.deco}
          aria-hidden
        >
          <path d="M50 0 L61 28 L88 12 L72 39 L100 50 L72 61 L88 88 L61 72 L50 100 L39 72 L12 88 L28 61 L0 50 L28 39 L12 12 L39 28 Z" />
        </svg>
      }
    >
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <Stat value={fig(snap.level)} label="Level" />
        <Stat value={fig(snap.xp.toLocaleString())} unit="xp" label="Earned in total" />
        <Stat value={fig(snap.proves.passed)} unit={`of ${fig(snap.proves.total)}`} label="Skill tests passed" />
      </div>

      <div className="mt-4">
        <Meter
          value={snap.levelPct}
          on="ink"
          label={`Level ${snap.level} → ${snap.level + 1}`}
          caption={fig(`${snap.xpToNext} xp to go`)}
        />
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: inkAlpha(0.62) }}>
        <Flame size={12} strokeWidth={2.3} />
        {fig(
          snap.questsReady > 0
            ? `${snap.questsReady} quest${snap.questsReady > 1 ? 's' : ''} ready to claim`
            : `${snap.questXpAvailable} xp sitting in open quests`,
        )}
      </p>
    </Tile>
  );
}
