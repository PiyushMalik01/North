'use client';

import { Flame } from 'lucide-react';
import { Stat } from '@/components/app/ui/Stat';
import { Meter } from '@/components/app/ui/Meter';
import { PASTEL, inkAlpha } from '@/components/app/ui/palette';
import type { Snapshot } from '@/lib/dashboard/metrics';
import { Tile, useFigure } from './StatTile';

export function LevelTile({ snap }: { snap: Snapshot }) {
  const fig = useFigure();
  return (
    <Tile
      fill={PASTEL.blue.fill}
      title="Level"
      hint="Every 500 XP is one level. XP comes from lessons, assessments and quests - there is no way to earn it without finishing something."
      glyph={
        <svg
          className="pointer-events-none absolute -bottom-10 -right-7 rotate-[14deg]"
          width="150"
          height="150"
          viewBox="0 0 100 100"
          fill={PASTEL.blue.deco}
          aria-hidden
        >
          <path d="M50 0 L61 28 L88 12 L72 39 L100 50 L72 61 L88 88 L61 72 L50 100 L39 72 L12 88 L28 61 L0 50 L28 39 L12 12 L39 28 Z" />
        </svg>
      }
    >
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <Stat value={fig(snap.level)} label="Level" />
        <Stat value={fig(snap.xp.toLocaleString())} unit="xp" label="Earned in total" />
        <Stat value={fig(snap.proves.passed)} unit={`of ${fig(snap.proves.total)}`} label="Skill tests passed" />
      </div>

      <div className="mt-4">
        <Meter
          value={snap.levelPct}
          on="ink"
          label={`Level ${snap.level} → ${snap.level + 1}`}
          caption={fig(`${snap.xpToNext} xp to go`)}
        />
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: inkAlpha(0.62) }}>
        <Flame size={12} strokeWidth={2.3} />
        {fig(
          snap.questsReady > 0
            ? `${snap.questsReady} quest${snap.questsReady > 1 ? 's' : ''} ready to claim`
            : `${snap.questXpAvailable} xp sitting in open quests`,
        )}
      </p>
    </Tile>
  );
}
