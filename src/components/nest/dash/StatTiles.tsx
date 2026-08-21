'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { INK, PASTEL } from './palette';
import type { DashboardResponse } from '@/lib/dashboard/useDashboard';

/**
 * The four dashboard stat tiles.
 *
 * Every number here used to be a literal — a fixed "7-day streak", "540 xp / 4
 * proofs / 3 dives", "12 proven / 25 total", "03:45h in dive", and a bar chart
 * whose heights were a hardcoded array. They are all derived from
 * `/api/dashboard` now, and the tile that reported time spent is gone: the
 * platform runs no session timer, so there was nothing behind it.
 */
export function StatTiles({ data }: { data: DashboardResponse | null }) {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <StreakCard data={data} />
      <WeekCard data={data} />
      <SkillsCard data={data} />
      <LibraryCard data={data} />
    </div>
  );
}

function Stat({ value, unit, label }: { value: string | number; unit?: string; label: string }) {
  return (
    <div>
      <p className="text-[15.5px] leading-none" style={{ color: INK }}>
        <span className="font-bold tabular-nums">{value}</span>
        {unit && <span className="ml-1 text-[13px] font-medium">{unit}</span>}
      </p>
      <p
        className="mt-1.5 text-[9.5px] font-semibold uppercase tracking-[0.06em]"
        style={{ color: `${INK}73` }}
      >
        {label}
      </p>
    </div>
  );
}

function CardTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[19px] font-bold tracking-[-0.01em]" style={{ color: INK }}>
      {children}
    </h2>
  );
}

/* ---- gold: streak, with real active-day counts driving the bar chart ---- */

function StreakCard({ data }: { data: DashboardResponse | null }) {
  const [range, setRange] = useState(0);
  const reduce = useReducedMotion();

  const s = data?.streak;
  const ranges = [
    { value: s?.thisWeekActiveDays ?? 0, unit: 'days', label: 'this week' },
    { value: s?.lastWeekActiveDays ?? 0, unit: 'days', label: 'last week' },
    { value: s?.thisMonthActiveDays ?? 0, unit: 'days', label: 'this month' },
  ];
  const bars = s?.weekBars ?? Array(7).fill(0);

  return (
    <div
      className="relative overflow-hidden rounded-[24px] p-5"
      style={{ background: PASTEL.gold.fill }}
    >
      <svg
        className="pointer-events-none absolute right-[-34px] top-[-30px] rotate-[18deg]"
        width="150"
        height="150"
        viewBox="0 0 100 100"
        fill={PASTEL.gold.deco}
        aria-hidden
      >
        <path d="M35 5 h30 v30 h30 v30 h-30 v30 h-30 v-30 h-30 v-30 h30 z" />
      </svg>
      <div className="relative">
        <CardTitle>Streak:</CardTitle>
        <p className="mt-1 text-[11px] font-medium" style={{ color: `${INK}8c` }}>
          {s?.current ? `${s.current} day run` : 'no run yet'}
        </p>
        <div className="mt-3 flex gap-6">
          {ranges.map((r, i) => (
            <button
              key={r.label}
              onClick={() => setRange(i)}
              aria-pressed={range === i}
              className="text-left"
            >
              <Stat value={r.value} unit={r.unit} label={r.label} />
              <span
                className="mt-2 block h-[2px] w-full rounded-full transition-colors duration-300"
                style={{ background: range === i ? INK : `${INK}26` }}
              />
            </button>
          ))}
        </div>
        <div className="mt-4 flex h-[70px] items-end justify-between gap-2 px-0.5">
          {bars.map((h, i) => (
            <div key={i} className="flex h-full flex-1 items-end justify-center">
              <motion.span
                className="w-[11px] rounded-full"
                style={{ background: i === bars.length - 1 ? INK : PASTEL.gold.deco }}
                initial={reduce ? false : { height: '6%' }}
                animate={{ height: `${Math.max(h, 6)}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 26, delay: i * 0.03 }}
              />
            </div>
          ))}
        </div>
        <p className="mt-1 text-[10px]" style={{ color: `${INK}8c` }}>
          activity per day, this week
        </p>
      </div>
    </div>
  );
}

/* ---- pink: this week, with a sparkline drawn from real daily XP ---- */

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** Build an SVG path from the week's XP values. */
function sparkPath(values: number[], width = 320, height = 80): string {
  if (values.length === 0) return '';
  const peak = Math.max(...values, 1);
  const step = width / Math.max(values.length - 1, 1);
  return values
    .map((v, i) => {
      const x = Math.round(i * step);
      const y = Math.round(height - (v / peak) * (height - 12) - 6);
      return `${i === 0 ? 'M' : 'L'}${x} ${y}`;
    })
    .join(' ');
}

function WeekCard({ data }: { data: DashboardResponse | null }) {
  const reduce = useReducedMotion();
  const week = data?.thisWeek;
  const values = week?.xpByDay.map((d) => d.xp) ?? Array(7).fill(0);
  const path = sparkPath(values);
  const todayIndex = values.length - 1;

  return (
    <div
      className="relative overflow-hidden rounded-[24px] p-5"
      style={{ background: PASTEL.pink.fill }}
    >
      <svg
        className="pointer-events-none absolute right-[-24px] top-[-30px] rotate-[-10deg]"
        width="160"
        height="160"
        viewBox="0 0 100 100"
        fill={PASTEL.pink.deco}
        aria-hidden
      >
        <path d="M50 2 L60 30 L90 30 L66 48 L75 78 L50 60 L25 78 L34 48 L10 30 L40 30 Z" />
      </svg>
      <div className="relative">
        <CardTitle>This week:</CardTitle>
        <div className="mt-4 flex gap-6">
          <Stat value={week?.xpEarned ?? 0} unit="xp" label="Earned" />
          <Stat value={week?.coursesCompleted ?? 0} unit="courses" label="Finished" />
          <Stat value={week?.materialsCompleted ?? 0} unit="items" label="Worked through" />
        </div>
        <svg viewBox="0 0 320 80" className="mt-2 h-[80px] w-full" fill="none" aria-hidden>
          <motion.path
            d={path}
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reduce ? undefined : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: 'easeOut', delay: 0.2 }}
          />
          {values.length > 0 && (
            <motion.circle
              cx={320}
              cy={
                80 -
                (values[todayIndex] / Math.max(...values, 1)) * 68 -
                6
              }
              r="4.5"
              fill={INK}
              initial={reduce ? undefined : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 1.25, type: 'spring', stiffness: 400, damping: 20 }}
            />
          )}
        </svg>
        <div
          className="mt-1 flex justify-between text-[10px] font-medium"
          style={{ color: `${INK}8c` }}
        >
          {DAY_LETTERS.map((d, i) => (
            <span
              key={i}
              className={i === todayIndex ? 'font-bold' : undefined}
              style={i === todayIndex ? { color: INK } : undefined}
            >
              {d}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---- green: the catalogue ---- */

function SkillsCard({ data }: { data: DashboardResponse | null }) {
  const lib = data?.library;
  return (
    <div
      className="relative overflow-hidden rounded-[24px] p-5"
      style={{ background: PASTEL.green.fill }}
    >
      <svg
        className="pointer-events-none absolute right-9 top-[-8px]"
        width="150"
        height="150"
        viewBox="0 0 100 100"
        fill={PASTEL.green.deco}
        aria-hidden
      >
        <path d="M2 8 L98 2 L58 98 Z" />
      </svg>
      <div className="relative">
        <CardTitle>Courses:</CardTitle>
        <div className="mt-4 flex gap-6 pb-1">
          <Stat value={lib?.coursesCompleted ?? 0} unit="done" label="Completed" />
          <Stat value={lib?.coursesInProgress ?? 0} unit="open" label="In progress" />
          <Stat value={lib?.coursesTotal ?? 0} unit="total" label="In the library" />
        </div>
      </div>
    </div>
  );
}

/* ---- blue: what you have worked through ---- */

function LibraryCard({ data }: { data: DashboardResponse | null }) {
  const lib = data?.library;
  const hours = Math.floor((lib?.minutesOfMaterial ?? 0) / 60);
  const minutes = (lib?.minutesOfMaterial ?? 0) % 60;

  return (
    <div
      className="relative overflow-hidden rounded-[24px] p-5"
      style={{ background: PASTEL.blue.fill }}
    >
      <svg
        className="pointer-events-none absolute bottom-[-40px] right-[-28px] rotate-[14deg]"
        width="160"
        height="160"
        viewBox="0 0 100 100"
        fill={PASTEL.blue.deco}
        aria-hidden
      >
        <path d="M50 0 L61 28 L88 12 L72 39 L100 50 L72 61 L88 88 L61 72 L50 100 L39 72 L12 88 L28 61 L0 50 L28 39 L12 12 L39 28 Z" />
      </svg>
      <div className="relative">
        <CardTitle>Worked through:</CardTitle>
        <div className="mt-4 flex gap-6 pb-1">
          <Stat value={lib?.materialsCompleted ?? 0} unit="items" label="Materials" />
          <Stat
            value={hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}` : minutes}
            unit={hours > 0 ? 'h' : 'm'}
            label="Of material"
          />
          <Stat value={lib?.topicsTotal ?? 0} unit="topics" label="Available" />
        </div>
        {data?.nextUp && (
          <Link
            href={`/trace/course/${data.nextUp.courseId}`}
            className="relative mt-3 inline-block text-[11px] font-semibold underline-offset-4 hover:underline"
            style={{ color: INK }}
          >
            {data.nextUp.remaining} left in {data.nextUp.title} →
          </Link>
        )}
      </div>
    </div>
  );
}
