'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Snowflake } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { PASTEL } from '@/components/app/ui/palette';
import { dayOf, shiftDay, weekdayOf } from '@/lib/platform/activity';
import { useActivityLog } from '@/lib/activity/useActivity';

const WEEKS = 10;
const DAY_LABELS = ['M', '', 'W', '', 'F', '', 'S'];
const SWATCH = 'h-[11px] w-[11px] rounded-[3px]';

/**
 * The streak calendar, drawn from the activity log.
 *
 * Each square is one real IST day: shaded by the XP it earned, drawn with a
 * snowflake when a streak freeze covered it, or left empty when nothing
 * happened. The server decides today and the frozen days; the browser's clock
 * is never used.
 */
export function StreakGrid() {
  const { activity, today, frozen, loading, failed } = useActivityLog();
  const queryClient = useQueryClient();
  const reduce = useReducedMotion();

  // Start on the Monday of the week WEEKS-1 back, so columns are whole weeks.
  const mondayOffset = (weekdayOf(today) + 6) % 7;
  const firstDay = shiftDay(today, -(mondayOffset + (WEEKS - 1) * 7));
  const columns = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => shiftDay(firstDay, w * 7 + d))
  );
  const frozenDays = new Set(frozen);
  const days = columns.flat().filter((k) => k <= today);
  const activeDays = days.filter((k) => !frozenDays.has(k) && isLogged(dayOf(activity, k))).length;
  const max = Math.max(1, ...days.map((k) => dayOf(activity, k).xp));

  const shade = (xp: number, materials: number) => {
    if (xp === 0 && materials === 0) return 'var(--panel-2)';
    if (xp === 0) return PASTEL.gold.wash;
    const step = xp / max;
    if (step > 0.66) return PASTEL.gold.deco;
    if (step > 0.33) return PASTEL.gold.fill;
    return PASTEL.gold.wash;
  };

  const summary =
    `Last ${WEEKS} weeks: ${activeDays} active day${activeDays === 1 ? '' : 's'}` +
    (frozen.length ? `, and ${frozen.length} covered by a streak freeze (${frozen.join(', ')}).` : '.');

  return (
    <div>
      <div className="flex gap-2">
        <div className="flex flex-col justify-between py-[1px]" aria-hidden>
          {DAY_LABELS.map((l, i) => (
            <span key={i} className="h-[14px] text-[9px] font-bold leading-[14px] text-[var(--ink-3)]">
              {l}
            </span>
          ))}
        </div>

        <div role="img" aria-label={summary} className="no-scrollbar flex flex-1 gap-1 overflow-x-auto">
          {columns.map((week, w) => (
            <div key={w} className="flex flex-col gap-1">
              {week.map((key, d) => {
                const day = dayOf(activity, key);
                const future = key > today;
                const isFrozen = frozenDays.has(key);
                const what = isFrozen
                  ? 'covered by a streak freeze'
                  : `${day.xp} xp, ${day.materials} lesson${day.materials === 1 ? '' : 's'}`;
                return (
                  <motion.span
                    key={key}
                    className="flex h-[14px] w-[14px] shrink-0 items-center justify-center rounded-[4px]"
                    style={{
                      background: future
                        ? 'transparent'
                        : isFrozen
                          ? PASTEL.blue.fill
                          : shade(day.xp, day.materials),
                      border: future ? '1px dashed var(--line)' : 'none',
                      outline: key === today ? '1.5px solid var(--ink)' : 'none',
                      outlineOffset: 1,
                    }}
                    initial={reduce ? false : { opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25, delay: Math.min((w * 7 + d) * 0.004, 0.4) }}
                    title={future ? key : `${key}: ${what}`}
                  >
                    {isFrozen && <Snowflake size={9} strokeWidth={2.6} aria-hidden className="text-[var(--ink)]" />}
                  </motion.span>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {(loading || failed) && (
        <p role={failed ? 'alert' : 'status'} className="mt-2 flex flex-wrap items-center gap-x-3 text-[11.5px] font-semibold text-[var(--ink-2)]">
          {failed ? 'Could not load your activity.' : 'Loading your activity.'}
          {failed && (
            <button
              type="button"
              onClick={() => void queryClient.invalidateQueries({ queryKey: ['activity'] })}
              className="rounded-full bg-[var(--active)] px-3 py-1 text-[11.5px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
            >
              Try again
            </button>
          )}
        </p>
      )}

      <ul className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold text-[var(--ink-2)]">
        <li className="flex items-center gap-1.5">
          <span className={SWATCH} style={{ background: 'var(--panel-2)' }} />
          Nothing logged
        </li>
        <li className="flex items-center gap-1.5">
          Active, less
          {[PASTEL.gold.wash, PASTEL.gold.fill, PASTEL.gold.deco].map((c) => (
            <span key={c} className={SWATCH} style={{ background: c }} />
          ))}
          more
        </li>
        <li className="flex items-center gap-1.5">
          <span className={`${SWATCH} flex items-center justify-center`} style={{ background: PASTEL.blue.fill }}>
            <Snowflake size={8} strokeWidth={2.6} aria-hidden className="text-[var(--ink)]" />
          </span>
          Covered by a freeze
        </li>
        <li className="flex items-center gap-1.5">
          <span className={SWATCH} style={{ outline: '1.5px solid var(--ink)', outlineOffset: 1 }} />
          Today
        </li>
      </ul>
    </div>
  );
}

const isLogged = (d: { xp: number; materials: number }) => d.xp > 0 || d.materials > 0;
