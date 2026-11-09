'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, Flame, Trophy, Zap } from 'lucide-react';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { messageOf } from '@/components/app/ui/form';
import { useSnapshot } from '@/lib/dashboard/metrics';
import { useQuests } from '@/lib/quests/hooks';
import type { QuestDTO } from '@/lib/quests/types';
import { BonusSection } from './BonusSection';
import { QuestCard } from './QuestCard';
import { SparkRail } from './SparkRail';

/**
 * spark: quests and bonus XP.
 *
 * Every quest is verified. AUTO quests count what the server saw you do;
 * EVIDENCE quests and bonuses are approved by a teacher or admin. There are no
 * checkboxes to tick, because a tick proves nothing.
 */

const GROUPS: { period: QuestDTO['period']; label: string; icon: typeof Flame; hint: string }[] = [
  {
    period: 'DAILY',
    label: 'Daily',
    icon: Flame,
    hint: 'Resets at midnight. These are what keep a streak alive.',
  },
  {
    period: 'WEEKLY',
    label: 'Weekly',
    icon: CalendarDays,
    hint: 'Resets on Monday. Bigger asks, bigger XP.',
  },
  {
    period: 'ONCE',
    label: 'Milestones',
    icon: Trophy,
    hint: 'One-offs. They stay until you finish them.',
  },
];

type Filter = 'all' | 'ready' | 'open' | 'review' | 'done';

const IN_FILTER: Record<Filter, (q: QuestDTO) => boolean> = {
  all: () => true,
  ready: (q) => q.status === 'ready',
  open: (q) => q.status === 'in_progress' || q.status === 'open' || q.status === 'rejected',
  review: (q) => q.status === 'pending',
  done: (q) => q.status === 'claimed',
};

export function SparkView() {
  const { data: quests = [], isPending, error } = useQuests();
  const snap = useSnapshot();
  const [filter, setFilter] = useState<Filter>('all');

  const counts = useMemo(
    () =>
      Object.fromEntries(
        (Object.keys(IN_FILTER) as Filter[]).map((f) => [f, quests.filter(IN_FILTER[f]).length])
      ) as Record<Filter, number>,
    [quests]
  );
  const options: PillOption[] = [
    { value: 'all', label: 'All', count: counts.all },
    { value: 'ready', label: 'Ready to claim', count: counts.ready },
    { value: 'open', label: 'In progress', count: counts.open },
    { value: 'review', label: 'In review', count: counts.review },
    { value: 'done', label: 'Done', count: counts.done },
  ];
  const visible = quests.filter(IN_FILTER[filter]);
  const unclaimedXp = quests
    .filter((q) => q.status !== 'claimed')
    .reduce((s, q) => s + q.reward, 0);

  return (
    <Page rail={<SparkRail snap={snap} ready={counts.ready} unclaimedXp={unclaimedXp} />}>
      <PageHeader
        zone="spark"
        title="Quests"
        lead="Small goals that pay XP, and every one is checked. Some count what you do in North automatically; the rest take proof a teacher approves."
      />

      <Pills
        options={options}
        value={filter}
        onChange={(v) => setFilter(v as Filter)}
        layoutId="spark-filter"
        ariaLabel="Filter quests"
        className="mb-5"
      />

      {isPending ? (
        <div aria-busy="true" className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-[210px] animate-pulse rounded-[22px] bg-[var(--panel)] motion-reduce:animate-none"
            />
          ))}
        </div>
      ) : error ? (
        <p
          role="alert"
          className="rounded-[20px] bg-[var(--panel)] p-5 text-[13px] text-[var(--ink-2)]"
        >
          Quests could not load. {messageOf(error)}
        </p>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Zap}
          hue="mint"
          title={filter === 'done' ? 'Nothing finished yet' : 'Nothing here right now'}
          body={
            filter === 'done'
              ? 'Finished quests collect here so you can see what you have banked.'
              : 'Switch the filter to All to see every quest.'
          }
        />
      ) : (
        GROUPS.map(({ period, label, icon: Icon, hint }) => {
          const group = visible.filter((q) => q.period === period);
          if (group.length === 0) return null;
          return (
            <Section
              key={period}
              title={
                <span className="flex items-center gap-2">
                  <Icon size={15} strokeWidth={2.2} className="text-[var(--ink-2)]" />
                  {label}
                </span>
              }
              hint={hint}
            >
              <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
                {group.map((quest) => (
                  <QuestCard key={quest.id} quest={quest} />
                ))}
              </div>
            </Section>
          );
        })
      )}

      <BonusSection />
    </Page>
  );
}
