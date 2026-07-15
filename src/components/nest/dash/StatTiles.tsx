'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { INK, PASTEL } from './palette';

/**
 * The four dashboard stat tiles, cloned from the reference intelly cards:
 * solid pastel fills, a decorative glyph bleeding from a corner, a title with a
 * colon, a row of three mini-stats, and a mini chart. Recolored to North's pop
 * hues and filled with real learning stats.
 */
export function StatTiles() {
  return (
    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
      <StreakCard />
      <WeekCard />
      <SkillsCard />
      <FocusCard />
    </div>
  );
}

function Stat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <div>
      <p className="text-[15.5px] leading-none" style={{ color: INK }}>
        <span className="font-bold">{value}</span>
        {unit && <span className="ml-1 text-[13px] font-medium">{unit}</span>}
      </p>
      <p className="mt-1.5 text-[9.5px] font-semibold uppercase tracking-[0.06em]" style={{ color: `${INK}73` }}>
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

/* ---- gold: streak, with weekly-range tabs driving the bar chart ---- */

const RANGES: { value: string; unit: string; label: string; bars: number[] }[] = [
  { value: '7', unit: 'days', label: 'this week', bars: [60, 80, 40, 90, 70, 100, 85] },
  { value: '5', unit: 'days', label: 'last week', bars: [40, 60, 80, 30, 70, 50, 90] },
  { value: '23', unit: 'days', label: 'this month', bars: [70, 50, 90, 60, 80, 40, 75] },
];

function StreakCard() {
  const [range, setRange] = useState(0);
  const reduce = useReducedMotion();
  const bars = RANGES[range].bars;

  return (
    <div className="relative overflow-hidden rounded-[24px] p-5" style={{ background: PASTEL.gold.fill }}>
      <svg className="pointer-events-none absolute right-[-34px] top-[-30px] rotate-[18deg]" width="150" height="150" viewBox="0 0 100 100" fill={PASTEL.gold.deco} aria-hidden>
        <path d="M35 5 h30 v30 h30 v30 h-30 v30 h-30 v-30 h-30 v-30 h30 z" />
      </svg>
      <div className="relative">
        <CardTitle>Streak:</CardTitle>
        <div className="mt-4 flex gap-6">
          {RANGES.map((r, i) => (
            <button key={r.label} onClick={() => setRange(i)} aria-pressed={range === i} className="text-left">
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
            <div key={`${range}-${i}`} className="flex h-full flex-1 items-end justify-center">
              <motion.span
                className="w-[11px] rounded-full"
                style={{ background: i === bars.length - 1 ? INK : PASTEL.gold.deco }}
                initial={reduce ? false : { height: '8%' }}
                animate={{ height: `${h}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 26, delay: i * 0.03 }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---- pink: this week, with a line that draws to today's dot ---- */

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function WeekCard() {
  const reduce = useReducedMotion();
  return (
    <div className="relative overflow-hidden rounded-[24px] p-5" style={{ background: PASTEL.pink.fill }}>
      <svg className="pointer-events-none absolute right-[-24px] top-[-30px] rotate-[-10deg]" width="160" height="160" viewBox="0 0 100 100" fill={PASTEL.pink.deco} aria-hidden>
        <path d="M50 2 L60 30 L90 30 L66 48 L75 78 L50 60 L25 78 L34 48 L10 30 L40 30 Z" />
      </svg>
      <div className="relative">
        <CardTitle>This week:</CardTitle>
        <div className="mt-4 flex gap-6">
          <Stat value="540" unit="xp" label="Earned" />
          <Stat value="4" unit="proofs" label="Passed" />
          <Stat value="3" unit="dives" label="Shipped" />
        </div>
        <svg viewBox="0 0 320 96" className="mt-2 h-[80px] w-full" fill="none" aria-hidden>
          <motion.path
            d="M8 70 C40 66 52 40 84 44 C116 48 128 30 160 34 C192 38 204 20 236 26"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
            initial={reduce ? undefined : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, ease: 'easeOut', delay: 0.2 }}
          />
          <path d="M236 26 C268 32 288 30 312 22" stroke={PASTEL.pink.deco} strokeWidth="2.2" strokeLinecap="round" />
          <motion.circle
            cx="236" cy="26" r="4.5" fill={INK}
            initial={reduce ? undefined : { scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 1.25, type: 'spring', stiffness: 400, damping: 20 }}
          />
        </svg>
        <div className="mt-1 flex justify-between text-[10px] font-medium" style={{ color: `${INK}8c` }}>
          {DAYS.map((d, i) => (
            <span key={i} className={i === 5 ? 'font-bold' : undefined} style={i === 5 ? { color: INK } : undefined}>
              {d}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---- green: skills ---- */

function SkillsCard() {
  return (
    <div className="relative overflow-hidden rounded-[24px] p-5" style={{ background: PASTEL.green.fill }}>
      <svg className="pointer-events-none absolute right-9 top-[-8px]" width="150" height="150" viewBox="0 0 100 100" fill={PASTEL.green.deco} aria-hidden>
        <path d="M2 8 L98 2 L58 98 Z" />
      </svg>
      <div className="relative">
        <CardTitle>Skills:</CardTitle>
        <div className="mt-4 flex gap-6 pb-1">
          <Stat value="12" unit="proven" label="Complete" />
          <Stat value="25" unit="total" label="On the tree" />
          <Stat value="3" unit="lines" label="Branches" />
        </div>
      </div>
    </div>
  );
}

/* ---- blue: focus ---- */

function FocusCard() {
  return (
    <div className="relative overflow-hidden rounded-[24px] p-5" style={{ background: PASTEL.blue.fill }}>
      <svg className="pointer-events-none absolute bottom-[-40px] right-[-28px] rotate-[14deg]" width="160" height="160" viewBox="0 0 100 100" fill={PASTEL.blue.deco} aria-hidden>
        <path d="M50 0 L61 28 L88 12 L72 39 L100 50 L72 61 L88 88 L61 72 L50 100 L39 72 L12 88 L28 61 L0 50 L28 39 L12 12 L39 28 Z" />
      </svg>
      <div className="relative">
        <CardTitle>Focus:</CardTitle>
        <div className="mt-4 flex gap-6 pb-1">
          <Stat value="03:45" unit="h" label="In dive" />
          <Stat value="00:45" unit="m" label="In prove" />
          <Stat value="00:20" unit="m" label="In huddle" />
        </div>
      </div>
    </div>
  );
}
