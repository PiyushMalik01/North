'use client';

import Link from 'next/link';
import { ArrowUpRight, Lock, Unlock } from 'lucide-react';
import { Stat } from '@/components/app/ui/Stat';
import { Meter } from '@/components/app/ui/Meter';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import type { Snapshot } from '@/lib/dashboard/metrics';
import { Tile, useFigure } from './StatTile';

export function PathTile({ snap }: { snap: Snapshot }) {
  const fig = useFigure();
  return (
    <Tile
      fill={PASTEL.mint.fill}
      title="Skill path"
      hint="Your skill tree has a fixed number of nodes. A node opens once every node it depends on is done, and closes out when you pass its assessment."
      glyph={
        <svg
          className="pointer-events-none absolute -right-4 -top-6 rotate-[8deg]"
          width="130"
          height="130"
          viewBox="0 0 100 100"
          fill={PASTEL.mint.deco}
          aria-hidden
        >
          <path d="M50 4 L92 50 L50 96 L8 50 Z" />
        </svg>
      }
    >
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-3">
        <Stat value={fig(snap.nodes.done)} unit={`of ${fig(snap.nodes.total)}`} label="Skills proven" />
        <Stat value={fig(snap.nodes.available.length)} label="Open to you now" />
        <Stat value={fig(snap.branches.length)} label="Branches" />
      </div>

      <div className="mt-4">
        <Meter
          value={snap.nodes.pct}
          on="ink"
          label="Whole path"
          caption={fig(`${snap.nodes.pct}% complete`)}
        />
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: inkAlpha(0.62) }}>
        {snap.nextNode ? (
          <>
            <Unlock size={12} strokeWidth={2.3} />
            Next open skill: {snap.nextNode.name}
          </>
        ) : (
          <>
            <Lock size={12} strokeWidth={2.3} />
            Nothing open. Finish the lessons of a skill to unlock more
          </>
        )}
      </p>
      <Link
        href="/trace/map"
        className="mt-auto inline-flex w-fit items-center gap-1 pt-3 text-[12px] font-bold underline decoration-transparent underline-offset-2 transition-colors hover:decoration-current"
        style={{ color: INK }}
      >
        See the whole map
        <ArrowUpRight size={13} strokeWidth={2.4} />
      </Link>
    </Tile>
  );
}

