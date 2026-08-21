'use client';

import { motion } from 'framer-motion';
import { Card, CardLabel } from '@/components/nest/cards/Card';
import { item } from '@/components/nest/cards/motion';
import { describeAction, useActivity } from '@/lib/activity/useActivity';
import { timeAgo } from '@/lib/huddle/time';

/**
 * The user's own activity timeline, from `ActivityLog`.
 *
 * This used to render five hardcoded entries ("Passed JavaScript Core prove ·
 * +140 xp — 2h ago") identically for every account, including brand new ones.
 */
export function TrailList() {
  const { data, loading } = useActivity();
  const items = data?.trail ?? [];

  return (
    <motion.div variants={item}>
      <Card>
        <CardLabel className="mb-4">trail</CardLabel>

        {loading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-8 animate-pulse rounded"
                style={{ background: 'color-mix(in srgb, var(--text-muted) 12%, transparent)' }}
              />
            ))}
          </div>
        )}

        {!loading && items.length === 0 && (
          <p className="py-4 text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Nothing here yet. Finish a piece of material and it shows up.
          </p>
        )}

        <ol className="flex flex-col gap-0">
          {items.map((entry, i) => (
            <li key={entry.id} className="flex items-start gap-3">
              {/* connector column */}
              <div className="flex flex-col items-center" style={{ minWidth: 16 }}>
                <span
                  className="mt-1 h-2 w-2 shrink-0 rounded-full"
                  style={{ background: 'var(--text-primary)' }}
                />
                {i < items.length - 1 && (
                  <span
                    className="w-px grow"
                    style={{
                      minHeight: 24,
                      background: 'color-mix(in srgb, var(--text-muted) 28%, transparent)',
                    }}
                  />
                )}
              </div>

              <div className="pb-4">
                <p className="text-[13px] leading-snug" style={{ color: 'var(--text-primary)' }}>
                  {describeAction(entry.action, entry.details)}
                  {entry.xpEarned !== 0 && (
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {' · '}
                      {entry.xpEarned > 0 ? '+' : ''}
                      {entry.xpEarned} xp
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {timeAgo(entry.at)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </motion.div>
  );
}
