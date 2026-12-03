'use client';

import { Map as MapIcon } from 'lucide-react';
import { Page, Section } from '@/components/app/ui/Page';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { useLifePlan } from '@/lib/planner/usePlanner';
import { CheckpointForm } from './CheckpointForm';
import { LifePeriodCard } from './LifePeriodCard';

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const month = (iso: string) => {
  const d = new Date(`${iso}T00:00:00.000Z`);
  return `${MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

/** The life planner at /chart/planner: from this week to graduation. */
export default function LifePlanner() {
  const { data, isPending, isError, refetch } = useLifePlan();
  const header = (
    <>
      <PageHeader
        zone="chart"
        title="Your life planner"
        lead="This week, this month, this half and every year to graduation. Your plan fills it in; add what only you know."
      />
      <ZoneTabs />
    </>
  );

  if (isPending || isError || !data) {
    return (
      <Page>
        {header}
        {isError ? (
          <EmptyState
            icon={MapIcon}
            title="Your planner did not load"
            body="Nothing is lost. Try again in a moment."
            action={{ label: 'Try again', onClick: () => void refetch() }}
          />
        ) : (
          <div
            className="h-64 animate-pulse rounded-[24px]"
            style={{ background: 'var(--panel-2)' }}
            aria-busy="true"
          />
        )}
      </Page>
    );
  }

  const near = data.periods.filter((p) => p.horizon !== 'YEAR');
  const years = data.periods.filter((p) => p.horizon === 'YEAR');

  return (
    <Page
      rail={
        <>
          <div
            className="rounded-[24px] p-[18px]"
            style={{ background: PASTEL.purple.fill, color: INK }}
          >
            <p
              className="text-[10px] font-bold uppercase tracking-[0.12em]"
              style={{ color: inkAlpha(0.55) }}
            >
              Graduation
            </p>
            <p className="mt-2 text-[24px] font-extrabold leading-none">{month(data.graduation)}</p>
            <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.7) }}>
              {data.assumedYear
                ? 'Counted from year 1, because your year of study is not set. Set it in Settings.'
                : 'Counted from the year of study in your profile.'}
              {data.planEnds && ` Your plan finishes around ${month(data.planEnds)}.`}
            </p>
          </div>
          <CheckpointForm periods={data.periods} />
        </>
      }
    >
      {header}
      <Section
        title="Coming up"
        hint="From your timetable and your plan. Skill checkpoints tick when you pass the test."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {near.map((p) => (
            <LifePeriodCard
              key={`${p.horizon}:${p.start}`}
              period={p}
              empty={
                p.horizon === 'WEEK'
                  ? 'Nothing timetabled this week. Set your hours on the timetable.'
                  : 'Nothing from your plan lands here.'
              }
            />
          ))}
        </div>
      </Section>
      <Section
        title="Year by year"
        hint="Suggestions are general; replace them with your own checkpoints."
      >
        <div className="grid gap-4 md:grid-cols-2">
          {years.map((p) => (
            <LifePeriodCard key={p.start} period={p} empty="Nothing here yet." />
          ))}
        </div>
      </Section>
    </Page>
  );
}
