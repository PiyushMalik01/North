'use client';

import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Explain } from '@/components/app/ui/Explain';
import { PASTEL } from '@/components/app/ui/palette';
import { activeCount, dayOf, lastDays, total, weekdayOf } from '@/lib/platform/activity';
import { useActivityLog } from '@/lib/activity/useActivity';

/**
 * XP per day, straight from the activity log.
 *
 * The version this replaced drew five arbitrary pastel segments per bar from a
 * hardcoded table, with no unit, no legend and no way to tell what a segment
 * meant. One series, one unit, one sentence of explanation, and a real empty
 * state for the first-week case.
 */

const RANGES = [
  { key: '7', label: '7 days', days: 7 },
  { key: '30', label: '30 days', days: 30 },
] as const;

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ActivityCard() {
  const { activity, today, loading, failed } = useActivityLog();
  // Not a real zero until the server has answered.
  const pending = loading || failed;
  const [rangeKey, setRangeKey] = useState<'7' | '30'>('7');
  const reduce = useReducedMotion();

  const range = RANGES.find((r) => r.key === rangeKey) ?? RANGES[0];
  const keys = today ? lastDays(range.days, today) : [];
  const sum = total(activity, keys);
  const days = activeCount(activity, keys);
  const max = Math.max(1, ...keys.map((k) => dayOf(activity, k).xp));
  const empty = !pending && sum.xp === 0;

  return (
    <div className="rounded-[20px] p-[18px] shadow-[0_1px_2px_rgba(27,25,23,0.04)]" style={{ background: 'var(--panel)' }}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--ink)]">
          XP per day
          <Explain text="One bar per day. Height is the XP you earned that day, so a gap is a day you did not study." />
        </span>
        <div
          className="flex items-center gap-0.5 rounded-full p-0.5"
          style={{ background: 'var(--panel-2)' }}
        >
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRangeKey(r.key)}
              aria-pressed={rangeKey === r.key}
              className="rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors"
              style={
                rangeKey === r.key
                  ? { background: 'var(--active)', color: 'var(--active-fg)' }
                  : { color: 'var(--ink-2)' }
              }
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={`${rangeKey}-${pending ? '-' : sum.xp}`}
            className="text-[24px] font-extrabold tabular-nums text-[var(--ink)]"
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {pending ? '-' : sum.xp.toLocaleString()}
          </motion.span>
        </AnimatePresence>
        <span className="text-[12px] font-semibold text-[var(--ink-2)]">
          xp in the last {range.label}
        </span>
      </div>

      <div className="mt-3 flex h-[62px] items-end gap-[3px]" aria-hidden>
        {keys.map((key, i) => {
          const day = dayOf(activity, key);
          const h = !pending && day.xp > 0 ? 8 + (day.xp / max) * 50 : 3;
          const isToday = i === keys.length - 1;
          return (
            <motion.span
              key={key}
              className="min-w-0 flex-1 rounded-full"
              style={{
                background:
                  !pending && day.xp > 0
                    ? isToday
                      ? 'var(--active)'
                      : PASTEL.purple.deco
                    : 'var(--panel-2)',
                height: h,
              }}
              initial={reduce ? false : { height: 3 }}
              animate={{ height: h }}
              transition={{ duration: 0.4, delay: Math.min(i * 0.012, 0.3) }}
              title={`${key}: ${day.xp} xp`}
            />
          );
        })}
      </div>

      {/* a name under each of 7 bars; 30 bars only have room for the ends */}
      <div className="mt-1 flex justify-between gap-[3px] text-[10px] font-bold text-[var(--ink-3)]" aria-hidden>
        {range.days === 7 ? (
          keys.map((key) => (
            <span key={key} className="min-w-0 flex-1 text-center">
              {key === today ? 'Today' : DAY_NAMES[weekdayOf(key)]}
            </span>
          ))
        ) : (
          <>
            <span>30 days ago</span>
            <span>Today</span>
          </>
        )}
      </div>

      <p className="mt-2.5 text-[11.5px] font-medium leading-[1.45] text-[var(--ink-2)]">
        {pending
          ? failed
            ? 'Could not load your activity.'
            : 'Loading your activity.'
          : empty
            ? 'Nothing logged yet. Finish one lesson and this fills in from tomorrow.'
            : `Active on ${days} of the last ${range.days} days · ${sum.materials} lesson${sum.materials === 1 ? '' : 's'}, ${sum.proves} assessment${sum.proves === 1 ? '' : 's'}.`}
      </p>
    </div>
  );
}
