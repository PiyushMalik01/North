'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronDown, Flame } from 'lucide-react';
import { INK } from './palette';
import { useActivity } from '@/lib/activity/useActivity';
import { useProgressStore } from '@/store/progressStore';

/**
 * The activity card.
 *
 * Both of its datasets used to be hardcoded — a "Year" series of seven invented
 * months and a "Month" series of seven invented days, with a derived hours
 * readout and an unconditional "Great streak" pill. Nothing behind it was
 * measured. It now plots the user's own `ActivityLog`, counting events; the
 * platform runs no session timer, so it does not claim to report hours.
 */

const BAR_FILL = '#CFCBFF';
const BAR_FILL_MUTED = '#E6E4FF';

type Range = 'Week' | '5 weeks';

interface Bar {
  label: string;
  full: string;
  count: number;
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ActivityCard() {
  const [range, setRange] = useState<Range>('Week');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const reduce = useReducedMotion();

  const { data, loading } = useActivity();
  const streak = useProgressStore((s) => s.streakDays);

  const bars = useMemo<Bar[]>(() => {
    const calendar = data?.calendar ?? [];
    if (calendar.length === 0) return [];

    if (range === 'Week') {
      return calendar.slice(-7).map((c) => {
        const d = new Date(`${c.day}T00:00:00Z`);
        return { label: WEEKDAY[d.getUTCDay()], full: c.day, count: c.count };
      });
    }

    // Five buckets of seven days, oldest first.
    const weeks: Bar[] = [];
    for (let i = 0; i < calendar.length; i += 7) {
      const chunk = calendar.slice(i, i + 7);
      if (chunk.length === 0) continue;
      weeks.push({
        label: `W${weeks.length + 1}`,
        full: `${chunk[0].day} – ${chunk[chunk.length - 1].day}`,
        count: chunk.reduce((sum, c) => sum + c.count, 0),
      });
    }
    return weeks;
  }, [data, range]);

  const activeIndex = selected ?? bars.length - 1;
  const current = bars[activeIndex];
  const peak = Math.max(...bars.map((b) => b.count), 1);
  const total = bars.reduce((sum, b) => sum + b.count, 0);

  return (
    <div className="rounded-[20px] p-[18px]" style={{ background: 'var(--panel)' }}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[var(--ink-2)]">Activity</span>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            className="flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--panel-2)]"
            style={{ border: '1px solid var(--line)' }}
          >
            {range}
            <ChevronDown
              size={12}
              strokeWidth={2.2}
              className={menuOpen ? 'rotate-180 transition-transform' : 'transition-transform'}
            />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                className="absolute right-0 top-9 z-10 w-[110px] overflow-hidden rounded-[14px] p-1"
                style={{
                  background: 'var(--panel)',
                  boxShadow: '0 12px 30px -10px rgba(27,25,23,0.25)',
                  border: '1px solid var(--line)',
                }}
                initial={reduce ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {(['Week', '5 weeks'] as Range[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => {
                      setRange(r);
                      setSelected(null);
                      setMenuOpen(false);
                    }}
                    className="block w-full rounded-[10px] px-2.5 py-1.5 text-left text-[12px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--panel-2)]"
                    style={range === r ? { background: 'var(--panel-2)' } : undefined}
                  >
                    {r}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2.5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={`${range}-${current?.count ?? 0}`}
            className="text-[24px] font-extrabold tabular-nums"
            style={{ color: 'var(--ink)' }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {current?.count ?? 0}
          </motion.span>
        </AnimatePresence>
        <span className="text-[12px] font-medium text-[var(--ink-2)]">
          {current?.count === 1 ? 'thing done' : 'things done'}
        </span>
        {streak > 0 && (
          <span
            className="flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold"
            style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
          >
            <Flame size={13} fill="#F2A93B" strokeWidth={0} />
            {streak}-day streak
          </span>
        )}
      </div>

      {loading && <div className="mt-3 h-[70px] animate-pulse rounded-xl bg-[var(--panel-2)]" />}

      {!loading && total === 0 && (
        <p className="mt-3 text-[12px] text-[var(--ink-3)]">
          Nothing logged in this window yet.
        </p>
      )}

      {!loading && total > 0 && (
        <div className="mt-3 flex items-end justify-between">
          {bars.map((bar, i) => (
            <BarCol
              key={`${range}-${bar.full}`}
              bar={bar}
              height={Math.max(Math.round((bar.count / peak) * 64), 6)}
              selected={activeIndex === i}
              onSelect={() => setSelected(i)}
              reduce={!!reduce}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function BarCol({
  bar,
  height,
  selected,
  onSelect,
  reduce,
}: {
  bar: Bar;
  height: number;
  selected: boolean;
  onSelect: () => void;
  reduce: boolean;
}) {
  const column = (
    <div className="flex w-[24px] flex-col justify-end overflow-hidden rounded-full" style={{ height: 64 }}>
      <motion.span
        initial={reduce ? false : { height: 0 }}
        animate={{ height }}
        transition={{ duration: 0.45, ease: [0.21, 0.6, 0.35, 1] }}
        style={{ background: selected ? BAR_FILL : BAR_FILL_MUTED }}
      />
    </div>
  );

  return (
    <button
      onClick={onSelect}
      aria-pressed={selected}
      title={`${bar.full}: ${bar.count} ${bar.count === 1 ? 'event' : 'events'}`}
      className="relative flex flex-col items-center"
    >
      {selected ? (
        <motion.div
          layoutId="activity-capsule"
          className="flex flex-col items-center rounded-full p-1"
          style={{ border: `1.5px solid ${INK}` }}
          transition={{ type: 'spring', stiffness: 450, damping: 36 }}
        >
          {column}
          <span
            className="mt-1.5 flex h-[18px] w-[28px] items-center justify-center rounded-full text-[9px] font-semibold text-white"
            style={{ background: INK }}
          >
            {bar.label.slice(0, 3)}
          </span>
        </motion.div>
      ) : (
        <div className="flex flex-col items-center pb-1.5">
          {column}
          <span className="mt-2.5 text-[10px] font-medium text-[var(--ink-3)]">
            {bar.label.slice(0, 3)}
          </span>
        </div>
      )}
    </button>
  );
}
