'use client';

import type { Snapshot } from '@/lib/dashboard/metrics';
import { StreakTile } from './StreakTile';
import { WeekTile } from './WeekTile';
import { PathTile } from './PathTile';
import { LevelTile } from './LevelTile';

/**
 * The four dashboard tiles, each answering one question and nothing else:
 *
 *   consistency - am I showing up?        (streak)
 *   volume      - how much did I do?      (this week, vs last week)
 *   progress    - how far along am I?     (skill path)
 *   standing    - what have I earned?     (level)
 *
 * Every number comes from the snapshot, and anything a first-time reader could
 * misread carries a one-sentence explanation.
 */
export function StatTiles({ snap }: { snap: Snapshot }) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
      <StreakTile snap={snap} />
      <WeekTile snap={snap} />
      <PathTile snap={snap} />
      <LevelTile snap={snap} />
    </div>
  );
}
