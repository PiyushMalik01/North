'use client';

import { Award, Lock } from 'lucide-react';
import { Meter } from '@/components/app/ui/Meter';
import { INK, PASTEL } from '@/components/app/ui/palette';
import type { GleamState } from '@/lib/platform/gleam-rules';

/**
 * The badge case. A locked gleam shows how close it is rather than just going
 * grey, because "3 of 7 days" is a reason to come back and a padlock is not.
 */
export function GleamGrid({ states, ready }: { states: GleamState[]; ready: boolean }) {
  const earned = states.filter((g) => g.earned).length;

  return (
    <section
      className="rounded-[24px] p-5"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[15px] font-bold text-[var(--ink)]">Gleams</h2>
        <span className="text-[12px] font-semibold text-[var(--ink-2)]">
          {ready ? `${earned} of ${states.length} earned` : ''}
        </span>
      </div>
      <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
        Badges for things North can verify. Every one is awarded automatically the moment its
        condition is true.
      </p>

      {!ready ? (
        <p role="status" className="mt-4 text-[12.5px] font-semibold text-[var(--ink-2)]">
          Your gleams show once your progress and activity have loaded.
        </p>
      ) : (
      <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {states.map(({ def, earned: isEarned, progress, caption }) => (
          <li
            key={def.id}
            className="flex flex-col rounded-[16px] p-3.5"
            style={{
              background: isEarned ? PASTEL.gold.wash : 'var(--panel-2)',
              border: `1px solid ${isEarned ? PASTEL.gold.deco : 'transparent'}`,
            }}
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full"
              style={{
                background: isEarned ? PASTEL.gold.fill : 'var(--panel)',
                color: isEarned ? INK : 'var(--ink-3)',
              }}
            >
              {isEarned ? <Award size={17} strokeWidth={2} /> : <Lock size={14} strokeWidth={2.2} />}
            </span>

            <p
              className="mt-2.5 text-[13px] font-bold leading-tight"
              style={{ color: isEarned ? INK : 'var(--ink-2)' }}
            >
              {def.name}
            </p>
            <p className={`mt-1 flex-1 text-[11.5px] leading-[1.4] text-[var(--ink-2)]${isEarned ? ' on-pastel' : ''}`}>
              {isEarned ? def.desc : def.how}
            </p>

            {!isEarned && (
              <div className="mt-2.5">
                <Meter value={progress} hue="gold" height={4} caption={caption} />
              </div>
            )}
          </li>
        ))}
      </ul>
      )}
    </section>
  );
}
