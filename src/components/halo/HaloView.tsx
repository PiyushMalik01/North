'use client';

import { Download } from 'lucide-react';
import { useProgressStore } from '@/store/progressStore';
import { useSnapshot } from '@/lib/dashboard/metrics';
import { earnedGleams } from '@/lib/platform/gleam-rules';
import { activeCount, lastDays } from '@/lib/platform/activity';
import { useActivityLog, useActivityStatus } from '@/lib/activity/useActivity';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { GleamGrid } from './GleamGrid';
import { TrailList } from './TrailList';
import { StreakPanel } from './StreakPanel';
import { AttributesPanel } from './AttributesPanel';
import { AuraPanel } from './AuraPanel';
import { HaloHero } from './HaloHero';
import { HaloRail } from './HaloRail';
import { ProofPanel } from './ProofPanel';

/**
 * halo - your record.
 *
 * Everything here is derived from real progress. Each panel reads its own data
 * and shows its own loading and error state, so one failed read (activity, the
 * play summary) never blanks the rest of the page.
 */
export function HaloView() {
  const snap = useSnapshot();
  const activityStatus = useActivityStatus();
  const freezes = useProgressStore((s) => s.streakFreezes);
  const { events, activity, today } = useActivityLog();

  const gleamStates = earnedGleams(snap);
  const earned = gleamStates.filter((g) => g.earned).length;
  const activeDays = today ? activeCount(activity, lastDays(30, today)) : null;

  return (
    <Page rail={<HaloRail snap={snap} activeDays={activeDays} />}>
      <PageHeader
        zone="halo"
        title="Your record"
        lead="Everything North can vouch for: skills proven, time put in, and the badges that came out of it. This is what a crest will export."
      />

      <HaloHero snap={snap} gleams={activityStatus === 'ready' ? earned : null} />

      <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-2 lg:items-start">
        <StreakPanel
          status={snap.status}
          streak={snap.streak}
          longest={snap.bestStreak}
          freezes={freezes}
        />
        <AttributesPanel status={snap.status} />
      </div>

      <div className="mt-3.5">
        <AuraPanel />
      </div>

      <div className="mt-3.5">
        <GleamGrid states={gleamStates} ready={snap.status === 'ready' && activityStatus === 'ready'} />
      </div>

      <div className="mt-3.5">
        <ProofPanel />
      </div>

      <div className="mt-3.5">
        <TrailList events={events} status={activityStatus} />
      </div>

      <section
        className="mt-3.5 flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ background: 'var(--panel-2)' }}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">
            crest
          </p>
          <p className="mt-1 text-[15px] font-bold text-[var(--ink)]">
            Your exportable skill passport
          </p>
          <p className="mt-1 max-w-[52ch] text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
            A verifiable page holding every skill you have proven and every assessment you have
            passed, shareable with a recruiter. It is in build - nothing you earn now is lost.
          </p>
        </div>
        <span
          className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] font-bold"
          style={{ background: 'var(--panel)', color: 'var(--ink-3)' }}
        >
          <Download size={14} strokeWidth={2.2} />
          Not available yet
        </span>
      </section>
    </Page>
  );
}
