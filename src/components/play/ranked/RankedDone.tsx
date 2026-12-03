import { Chip } from '@/components/app/ui/Chip';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Stat } from '@/components/app/ui/Stat';
import type { RankedState } from '@/lib/play/ranked';

/** The date of the next Monday, by arithmetic on the server's week key (YYYY-MM-DD), never the device clock. */
export function nextSetDate(week: string): string {
  const [y, m, d] = week.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 7)).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function gap(score: number, predicted: number): string {
  const by = Math.abs(score - predicted);
  return score > predicted ? `${by} points above your call.` : `${by} points below your call.`;
}

function ratingText(change: number): string {
  if (change === 0) return 'Your rating did not change.';
  return `Your rating moved by ${change > 0 ? '+' : ''}${change}.`;
}

/** A finished set. Facts only, the same tone for a hit and a miss. */
export function RankedDone({ ranked }: { ranked: RankedState }) {
  const { score, predicted, calledIt, ratingChange } = ranked;
  if (score === null || predicted === null || ratingChange === null) return null;
  return (
    <Panel>
      <PanelTitle className="text-[var(--ink)]">Your set is done</PanelTitle>
      <div className="mt-3 flex flex-wrap gap-x-8 gap-y-3">
        <Stat on="theme" value={score} unit="of 100" label="Your score" />
        <Stat on="theme" value={predicted} unit="of 100" label="You called" />
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-2 text-[13.5px] font-semibold text-[var(--ink)]">
        {calledIt ? (
          <Chip variant="solid" hue="mint">Called it</Chip>
        ) : (
          <span>{gap(score, predicted)}</span>
        )}
        {calledIt && <span className="text-[var(--ink-2)]">Your score was within 5 points of your call.</span>}
      </p>
      <p className="mt-3 text-[13.5px] text-[var(--ink-2)]">
        {ratingText(ratingChange)} Rating {ranked.rating}, tier {ranked.tier}. No XP is paid for a Ranked Set.
      </p>
      <p className="mt-2 text-[13.5px] text-[var(--ink-2)]">
        {ranked.title ? 'You hold the "Called it" title.' : 'You do not hold the "Called it" title right now.'}
      </p>
      <p className="mt-2 text-[13.5px] text-[var(--ink-2)]">
        Your next set opens on {nextSetDate(ranked.week)}.
      </p>
    </Panel>
  );
}
