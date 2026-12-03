'use client';

import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Stat } from '@/components/app/ui/Stat';
import { Explain } from '@/components/app/ui/Explain';
import { shiftDay } from '@/lib/platform/activity';
import { useActivityLog } from '@/lib/activity/useActivity';
import { FREEZE_EVERY, MAX_FREEZES } from '@/lib/progress/shared';
import type { LoadStatus } from '@/lib/dashboard/metrics';
import { StreakGrid } from './StreakGrid';

const FREEZE_RULE = `A freeze covers one missed day. You earn one for every ${FREEZE_EVERY} days of streak, up to ${MAX_FREEZES} held at a time.`;

/** A dash with a spoken reason, shown until the progress read has answered. */
export function Pending({ status }: { status: LoadStatus }) {
  return (
    <>
      <span aria-hidden>-</span>
      <span className="sr-only">{status === 'failed' ? 'not available' : 'loading'}</span>
    </>
  );
}

/** Names a figure for assistive tech and tests: the group is the label, its first line the value. */
function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      {children}
    </div>
  );
}

/** The one sentence under the figures, true for this learner today. */
function note(streak: number, longest: number, frozenYesterday: boolean): string {
  if (streak === 0) return 'No streak running. A new one starts the day you finish something.';
  if (frozenYesterday) return 'A freeze covered yesterday, so your streak kept going.';
  if (streak >= longest) return 'This is your longest streak so far, and it is still going.';
  return `Your longest run so far is ${longest} day${longest === 1 ? '' : 's'}.`;
}

/** Current streak, longest, freezes held, then the calendar. Never a zero before the read has answered. */
export function StreakPanel({
  status,
  streak,
  longest,
  freezes,
}: {
  status: LoadStatus;
  streak: number;
  longest: number;
  freezes: number;
}) {
  const { today, frozen } = useActivityLog();
  const ready = status === 'ready';
  const fresh = ready && streak === 0 && longest === 0 && freezes === 0;
  const value = (v: string | number) => (ready ? v : <Pending status={status} />);

  return (
    <Panel as="section" padded={false} className="p-5">
      <PanelTitle className="flex items-center gap-1.5">
        Streak
        <Explain text="A day counts once you finish a lesson, pass an assessment or claim a quest. Days are counted in India Standard Time." />
      </PanelTitle>

      {status === 'failed' && (
        <p role="alert" className="mt-2 text-[12.5px] font-semibold text-[var(--ink)]">
          Your streak could not be loaded. Reload the page to try again.
        </p>
      )}

      {fresh ? (
        <p className="mt-2 text-[13px] leading-[1.5] text-[var(--ink)]">
          Your streak starts the first day you finish a lesson, an assessment or a quest.
        </p>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-3 gap-3">
            <Group label="Current streak">
              <Stat on="theme" value={value(streak)} unit={ready ? (streak === 1 ? 'day' : 'days') : undefined} label="Current streak" />
            </Group>
            <Group label="Longest streak">
              <Stat on="theme" value={value(longest)} unit={ready ? (longest === 1 ? 'day' : 'days') : undefined} label="Longest streak" />
            </Group>
            <Group label="Freezes held">
              <Stat on="theme" value={value(`${freezes} of ${MAX_FREEZES}`)} label="Freezes held" />
            </Group>
          </div>
          {ready && (
            <p className="mt-3 text-[12.5px] leading-[1.5] text-[var(--ink)]">
              {note(streak, longest, today !== null && frozen.includes(shiftDay(today, -1)))}
            </p>
          )}
        </>
      )}
      <p className="mt-1.5 text-[12px] leading-[1.5] text-[var(--ink-2)]">{FREEZE_RULE}</p>

      <div className="mt-4">
        <StreakGrid />
      </div>
    </Panel>
  );
}
