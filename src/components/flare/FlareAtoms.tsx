'use client';

import { Zap, Calendar, Users, Trophy } from 'lucide-react';
import type { EventKind } from './types';
import { INK, PASTEL, type PastelKey } from '@/components/app/ui/palette';

/**
 * Shared flare atoms.
 *
 * The kind pill used to be coloured from `--brand-purple`, a variable that does
 * not exist in either theme, so `color-mix()` silently produced nothing and
 * every pill rendered the same. Each kind now has a real pastel of its own.
 */

export const KIND_META: Record<
  EventKind,
  { icon: React.ElementType; hue: PastelKey; label: string }
> = {
  HACKATHON: { icon: Trophy, hue: 'purple', label: 'Hackathon' },
  CONTEST: { icon: Zap, hue: 'salmon', label: 'Contest' },
  WORKSHOP: { icon: Calendar, hue: 'blue', label: 'Workshop' },
  MEETUP: { icon: Users, hue: 'mint', label: 'Meetup' },
};

export function KindPill({ kind }: { kind: EventKind }) {
  const meta = KIND_META[kind];
  const Icon = meta.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{ background: PASTEL[meta.hue].fill, color: INK }}
    >
      <Icon size={11} />
      {meta.label}
    </span>
  );
}

/** How full an event is. Says the number, not just a bar; no limit says so. */
export function SpotsBar({
  capacity,
  spotsLeft,
  taken,
}: {
  capacity: number | null;
  spotsLeft: number | null;
  taken: number;
}) {
  if (capacity === null || spotsLeft === null) {
    return (
      <p className="text-[11.5px] font-semibold text-[var(--ink-2)]">
        No limit on places{taken > 0 ? ` - ${taken} registered` : ''}
      </p>
    );
  }
  const pct = Math.min(100, Math.round((taken / capacity) * 100));
  const nearlyFull = spotsLeft > 0 && spotsLeft <= capacity * 0.15;

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[11.5px] font-semibold text-[var(--ink-2)]">
          {spotsLeft === 0 ? 'Full - registration closed' : `${spotsLeft} of ${capacity} places left`}
        </span>
        {nearlyFull && (
          <span className="text-[11px] font-bold" style={{ color: PASTEL.salmon.deco }}>
            filling up
          </span>
        )}
      </div>
      <span
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Places taken"
        className="block h-1.5 w-full overflow-hidden rounded-full"
        style={{ background: 'var(--panel-2)' }}
      >
        <span
          className="block h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: spotsLeft === 0 ? 'var(--ink-3)' : PASTEL.purple.deco,
          }}
        />
      </span>
    </div>
  );
}
