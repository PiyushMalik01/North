'use client';

import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import { Card, CardLabel } from './Card';
import { useProgressStore } from '@/store/progressStore';
import { useActivity } from '@/lib/activity/useActivity';

/**
 * Streak heatmap, built from the user's own `ActivityLog`.
 *
 * The cells used to come from a hardcoded 35-number array and the streak count
 * from a mock player object, so every visitor saw the same "7-day streak".
 */

/** Cap the shade at four events so one heavy day does not flatten the rest. */
function cellColor(count: number): string {
  if (count === 0) return 'color-mix(in srgb, var(--text-muted) 18%, transparent)';
  const level = Math.min(count, 4);
  return `color-mix(in srgb, var(--text-primary) ${18 + level * 20}%, transparent)`;
}

export function StreakCard() {
  const streakDays = useProgressStore((s) => s.streakDays);
  const { data, loading } = useActivity();
  const calendar = data?.calendar ?? [];

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between">
        <CardLabel>streak</CardLabel>
        <span className="flex items-center gap-1 text-xs font-bold text-[var(--text-primary)]">
          <Flame size={13} /> {streakDays}
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 35 }).map((_, i) => (
            <span
              key={i}
              className="aspect-square animate-pulse rounded-[4px]"
              style={{ background: 'color-mix(in srgb, var(--text-muted) 12%, transparent)' }}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1.5">
          {calendar.map((cell, i) => (
            <motion.span
              key={cell.day}
              className="aspect-square rounded-[4px]"
              style={{ background: cellColor(cell.count) }}
              title={`${cell.day}: ${cell.count} ${cell.count === 1 ? 'event' : 'events'}`}
              initial={{ opacity: 0, scale: 0.4 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: i * 0.012, ease: 'easeOut' }}
            />
          ))}
        </div>
      )}

      <p className="mt-3 text-[11px] text-[var(--text-secondary)]">
        {streakDays > 0
          ? 'last 5 weeks · keep the trail alive'
          : 'last 5 weeks · finish something today to start a streak'}
      </p>
    </Card>
  );
}
