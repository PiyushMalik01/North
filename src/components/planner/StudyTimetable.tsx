'use client';

import { useState } from 'react';
import { CalendarClock, Feather } from 'lucide-react';
import { Page, Section } from '@/components/app/ui/Page';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Stat } from '@/components/app/ui/Stat';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { useTickBlock, useTimetable } from '@/lib/planner/usePlanner';
import { DayColumn } from './DayColumn';
import { StudyHoursPanel } from './StudyHoursPanel';

/**
 * The study timetable at /chart/timetable: the learner's own plan laid on
 * their week. Reading it repairs missed days on the server, so what shows is
 * always current.
 */
export default function StudyTimetable() {
  const { data, isPending, isError, refetch } = useTimetable();
  const tick = useTickBlock();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const header = (
    <>
      <PageHeader
        zone="chart"
        title="Your study timetable"
        lead="Built from your plan and the hours you have. Miss a day and the next one is lighter: the plan moves along, it does not pile up."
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
            icon={CalendarClock}
            title="Your timetable did not load"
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

  const onTick = (day: string) => (nodeId: string, done: boolean) => {
    setBusyKey(`${day}:${nodeId}`);
    tick.mutate({ day, nodeId, done }, { onSettled: () => setBusyKey(null) });
  };
  const todayIndex = data.days.findIndex((d) => d.day === data.today);
  const today = data.days[todayIndex];
  const ahead = data.days.slice(todayIndex + 1);
  const past = data.days
    .slice(0, todayIndex)
    .filter((d) => d.sessions.length > 0)
    .reverse();
  const planEmpty = data.skillsLeft === 0;
  const tickFrom = new Date(Date.parse(`${data.today}T00:00:00.000Z`) - 6 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  return (
    <Page
      rail={
        <>
          <StudyHoursPanel weekMinutes={data.weekMinutes} assumed={data.assumed} />
          <div
            className="rounded-[24px] p-[18px]"
            style={{ background: PASTEL.mint.fill, color: INK }}
          >
            <p className="text-[13.5px] font-bold">How it works</p>
            <ul
              className="mt-2 flex flex-col gap-1.5 text-[12px] leading-[1.5]"
              style={{ color: inkAlpha(0.7) }}
            >
              <li>The order comes from your plan on trace, so the two always agree.</li>
              <li>Ticking a block is for you: skills still count only when you pass their test.</li>
              <li>Forgot to tick? You can tick the last six days.</li>
            </ul>
          </div>
        </>
      }
    >
      {header}

      {data.lighterToday && (
        <div
          className="mb-5 flex items-start gap-3 rounded-[20px] p-4"
          style={{ background: PASTEL.peach.fill, color: INK }}
          role="status"
        >
          <Feather size={18} strokeWidth={2} aria-hidden className="mt-0.5 shrink-0" />
          <p className="text-[13px] leading-[1.5]">
            <span className="font-bold">A lighter day.</span> Yesterday slipped, so today asks for a
            bit less. Everything else moved along.
          </p>
        </div>
      )}

      <div className="mb-6 grid grid-cols-3 gap-3">
        <Stat value={data.doneLastWeek} label="done, last 7 days" on="theme" />
        <Stat value={data.missedLastWeek} label="missed, last 7 days" on="theme" />
        <Stat value={data.skillsLeft} label="skills left in plan" on="theme" />
      </div>

      {planEmpty ? (
        <EmptyState
          icon={CalendarClock}
          title="Nothing left to schedule"
          body="Your plan has no skills left, or you have not picked any yet. Choose what to learn on trace and the timetable fills itself."
          action={{ label: 'Open trace', href: '/trace' }}
        />
      ) : (
        <>
          <Section title="Today" hint="Tick what you studied. Rest days stay empty on purpose.">
            {today && (
              <DayColumn
                day={today}
                today={data.today}
                canTick
                busyKey={busyKey}
                onTick={onTick(today.day)}
              />
            )}
          </Section>

          <Section
            title="Coming up"
            hint="Rebuilt every time you open this page, from your current plan."
          >
            <div className="grid gap-5 sm:grid-cols-2">
              {ahead.map((d) => (
                <DayColumn
                  key={d.day}
                  day={d}
                  today={data.today}
                  canTick={false}
                  busyKey={null}
                  onTick={() => {}}
                />
              ))}
            </div>
          </Section>
        </>
      )}

      {past.length > 0 && (
        <Section title="Last few days" hint="Missed blocks can still be ticked if you did them.">
          <div className="grid gap-5 sm:grid-cols-2">
            {past.map((d) => (
              <DayColumn
                key={d.day}
                day={d}
                today={data.today}
                canTick={d.day >= tickFrom}
                busyKey={busyKey}
                onTick={onTick(d.day)}
              />
            ))}
          </div>
        </Section>
      )}
    </Page>
  );
}
