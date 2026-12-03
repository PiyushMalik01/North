'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Snowflake } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { dayOf, shiftDay, weekdayOf } from '@/lib/platform/activity';
import { useActivityLog } from '@/lib/activity/useActivity';

/** `GET /api/activity` returns this many days ending today, and `frozen` only inside them. */
const WEEKS = 5;
const SWATCH = 'h-[11px] w-[11px] rounded-[3px]';
const NONE = 'bg-[var(--panel-2)]';
const LOW = 'bg-[var(--c-yellow)]/40';
const MID = 'bg-[var(--c-yellow)]';
const HIGH = 'bg-[var(--c-yellow-d)]';
const FROZEN = 'bg-[var(--c-blue)]';
const TODAY = 'outline outline-[1.5px] outline-offset-1 outline-[var(--ink)]';

/**
 * The streak calendar, drawn from the activity log.
 *
 * Each square is one real IST day of the last five weeks, exactly the window the
 * server sends: shaded by the XP it earned, drawn with a snowflake when a streak
 * freeze covered it, or left empty when nothing happened. The server decides
 * today and the frozen days; the browser's clock is never used, so until the
 * server has answered there is no grid at all.
 */
export function StreakGrid() {
  const { activity, today, frozen, failed } = useActivityLog();
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();

  if (failed) {
    return (
      <p role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px] font-semibold text-[var(--ink-2)]">
        Could not load your activity.
        <button
          type="button"
          onClick={() => void queryClient.invalidateQueries({ queryKey: ['activity'] })}
          className="rounded-full bg-[var(--active)] px-3 py-1 text-[11.5px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
        >
          Try again
        </button>
      </p>
    );
  }
  if (!today) {
    return (
      <p role="status" className="text-[12px] font-semibold text-[var(--ink-2)]">
        Loading your activity.
      </p>
    );
  }

  // Seven days a column, oldest first, ending on today: every row is one weekday.
  const firstDay = shiftDay(today, -(WEEKS * 7 - 1));
  const columns = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => shiftDay(firstDay, w * 7 + d))
  );
  const rowLabels = Array.from({ length: 7 }, (_, d) => 'SMTWTFS'[(weekdayOf(firstDay) + d) % 7]);
  const frozenDays = new Set(frozen);
  const days = columns.flat();
  const logged = (k: string) => dayOf(activity, k).xp > 0 || dayOf(activity, k).materials > 0;
  const activeDays = days.filter((k) => !frozenDays.has(k) && logged(k)).length;
  const max = Math.max(1, ...days.map((k) => dayOf(activity, k).xp));

  const shade = (k: string) => {
    const { xp } = dayOf(activity, k);
    if (!logged(k)) return NONE;
    if (xp === 0 || xp / max <= 0.33) return LOW;
    return xp / max > 0.66 ? HIGH : MID;
  };

  const summary =
    `Last ${WEEKS} weeks: ${activeDays} active day${activeDays === 1 ? '' : 's'}` +
    (frozen.length ? `, and ${frozen.length} covered by a streak freeze (${frozen.join(', ')}).` : '.');

  return (
    <div>
      <p className="mb-2 text-[11.5px] font-semibold text-[var(--ink-2)]">Last {WEEKS} weeks</p>
      <div className="flex gap-2">
        <div className="flex flex-col justify-between py-[3px]" aria-hidden>
          {rowLabels.map((l, i) => (
            <span key={i} className="h-[14px] text-[9px] font-bold leading-[14px] text-[var(--ink-3)]">
              {l}
            </span>
          ))}
        </div>

        <div role="img" aria-label={summary} className="no-scrollbar flex flex-1 gap-1 overflow-x-auto p-[3px]">
          {columns.map((week, w) => (
            <div key={w} className="flex flex-col gap-1">
              {week.map((key, d) => {
                const day = dayOf(activity, key);
                const isFrozen = frozenDays.has(key);
                return (
                  <motion.span
                    key={key}
                    className={cn(
                      'flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-[4px]',
                      isFrozen ? FROZEN : shade(key),
                      key === today && TODAY
                    )}
                    initial={reduce ? false : { opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25, delay: Math.min((w * 7 + d) * 0.004, 0.4) }}
                    title={
                      isFrozen
                        ? `${key}: covered by a streak freeze`
                        : `${key}: ${day.xp} xp, ${day.materials} lesson${day.materials === 1 ? '' : 's'}`
                    }
                  >
                    {isFrozen && <Snowflake size={9} strokeWidth={2.6} aria-hidden className="text-[var(--ink)]" />}
                  </motion.span>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <ul className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold text-[var(--ink-2)]">
        <li className="flex items-center gap-1.5">
          <span className={cn(SWATCH, NONE)} />
          Nothing logged
        </li>
        <li className="flex items-center gap-1.5">
          Active, less
          {[LOW, MID, HIGH].map((c) => (
            <span key={c} className={cn(SWATCH, c)} />
          ))}
          more
        </li>
        <li className="flex items-center gap-1.5">
          <span className={cn(SWATCH, FROZEN, 'flex items-center justify-center')}>
            <Snowflake size={8} strokeWidth={2.6} aria-hidden className="text-[var(--ink)]" />
          </span>
          Covered by a freeze
        </li>
        <li className="flex items-center gap-1.5">
          <span className={cn(SWATCH, TODAY)} />
          Today
        </li>
      </ul>
    </div>
  );
}
