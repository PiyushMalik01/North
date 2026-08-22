'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Flame } from 'lucide-react';
import { useProgressStore } from '@/store/progressStore';
import { Explain } from '@/components/app/ui/Explain';
import { PASTEL } from '@/components/app/ui/palette';
import { dayKey, dayOf, shiftDay } from '@/lib/platform/activity';
import { useActivityLog } from '@/lib/activity/useActivity';

const WEEKS = 10;
const DAY_LABELS = ['M', '', 'W', '', 'F', '', 'S'];

/**
 * The streak calendar, drawn from the activity log.
 *
 * The old one rendered a fixture of random numbers in five shades of grey with
 * no key, so a square told you nothing. Each square is now one real day,
 * shaded by how much XP it earned, with a legend and a readable date on hover.
 */
export function StreakGrid() {
  const { activity } = useActivityLog();
  const streak = useProgressStore((s) => s.streakDays);
  const reduce = useReducedMotion();

  const today = dayKey();
  // Start on the Monday of the week WEEKS-1 back, so columns are whole weeks.
  const todayDate = new Date();
  const mondayOffset = (todayDate.getDay() + 6) % 7;
  const firstDay = shiftDay(today, -(mondayOffset + (WEEKS - 1) * 7));

  const columns = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => shiftDay(firstDay, w * 7 + d)),
  );

  const values = columns.flat().map((k) => dayOf(activity, k).xp);
  const max = Math.max(1, ...values);

  const shade = (xp: number, materials: number) => {
    if (xp === 0 && materials === 0) return 'var(--panel-2)';
    if (xp === 0) return PASTEL.gold.wash;
    const step = xp / max;
    if (step > 0.66) return PASTEL.gold.deco;
    if (step > 0.33) return PASTEL.gold.fill;
    return PASTEL.gold.wash;
  };

  return (
    <section
      className="rounded-[24px] p-5"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-[var(--ink)]">
          Streak
          <Explain text="One square per day for the last ten weeks. A filled square means you finished something; the darker it is, the more XP that day earned." />
        </h2>
        <span className="flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink)]">
          <Flame size={13} strokeWidth={2.3} />
          {streak} day{streak === 1 ? '' : 's'} running
        </span>
      </div>

      <div className="mt-4 flex gap-2">
        <div className="flex flex-col justify-between py-[1px]">
          {DAY_LABELS.map((l, i) => (
            <span key={i} className="h-[14px] text-[9px] font-bold leading-[14px] text-[var(--ink-3)]">
              {l}
            </span>
          ))}
        </div>

        <div className="no-scrollbar flex flex-1 gap-1 overflow-x-auto">
          {columns.map((week, w) => (
            <div key={w} className="flex flex-col gap-1">
              {week.map((key, d) => {
                const day = dayOf(activity, key);
                const future = key > today;
                return (
                  <motion.span
                    key={key}
                    className="h-[14px] w-[14px] shrink-0 rounded-[4px]"
                    style={{
                      background: future ? 'transparent' : shade(day.xp, day.materials),
                      border: future ? '1px dashed var(--line)' : 'none',
                      outline: key === today ? '1.5px solid var(--ink)' : 'none',
                      outlineOffset: 1,
                    }}
                    initial={reduce ? false : { opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25, delay: Math.min((w * 7 + d) * 0.004, 0.4) }}
                    title={`${key}: ${day.xp} xp, ${day.materials} lesson${day.materials === 1 ? '' : 's'}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-2)]">
          Less
          {[
            'var(--panel-2)',
            PASTEL.gold.wash,
            PASTEL.gold.fill,
            PASTEL.gold.deco,
          ].map((c) => (
            <span key={c} className="h-[11px] w-[11px] rounded-[3px]" style={{ background: c }} />
          ))}
          More
        </span>
        <span className="text-[11px] font-semibold text-[var(--ink-3)]">
          Outlined square is today
        </span>
      </div>
    </section>
  );
}
