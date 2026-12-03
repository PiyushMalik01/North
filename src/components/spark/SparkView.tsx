'use client';

import { useEffect, useState } from 'react';
import { CalendarDays, Flame, RefreshCw, Trophy, Zap, type LucideIcon } from 'lucide-react';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { QuestCard } from './QuestCard';
import { SparkRail } from './SparkRail';
import { BonusSection } from './BonusSection';
import { useQuestStore } from '@/store/questStore';
import { useSnapshot } from '@/lib/dashboard/metrics';
import type { QuestPeriod, QuestState } from '@/lib/quests/rules';

/**
 * spark - quests. The server counts progress from real activity and pays the
 * reward; this screen only shows it and sends the claim.
 */

const GROUPS: { period: QuestPeriod; label: string; icon: LucideIcon; hint: string }[] = [
  {
    period: 'daily',
    label: 'Daily',
    icon: Flame,
    hint: 'Resets every day at midnight UTC. These are what keep a streak alive.',
  },
  {
    period: 'weekly',
    label: 'Weekly',
    icon: CalendarDays,
    hint: 'Resets on Monday at midnight UTC. Bigger asks.',
  },
  {
    period: 'once',
    label: 'Milestones',
    icon: Trophy,
    hint: 'One-offs. They stay until you finish them, however long that takes.',
  },
];

type Filter = 'all' | QuestState;

export function SparkView() {
  const { quests, hydrated, loadFailed, claiming, refresh, claim } = useQuestStore();
  const snap = useSnapshot();
  const [filter, setFilter] = useState<Filter>('all');

  // Lessons ticked elsewhere since the first load move the numbers.
  useEffect(() => {
    void refresh();
  }, [refresh]);

  const count = (state: QuestState) => quests.filter((q) => q.state === state).length;
  const options: PillOption[] = [
    { value: 'all', label: 'All', count: quests.length },
    { value: 'claimable', label: 'Ready to claim', count: count('claimable') },
    { value: 'open', label: 'In progress', count: count('open') },
    { value: 'claimed', label: 'Claimed', count: count('claimed') },
  ];
  const visible = filter === 'all' ? quests : quests.filter((q) => q.state === filter);

  return (
    <Page rail={<SparkRail snap={snap} claimable={count('claimable')} />}>
      <PageHeader
        zone="spark"
        title="Quests"
        lead="Small goals so a short session still counts for something. Finish lessons and skill tests and the quests fill themselves in."
      />

      <Pills
        options={options}
        value={filter}
        onChange={(v) => setFilter(v as Filter)}
        layoutId="spark-filter"
        ariaLabel="Filter quests"
        className="mb-5"
      />

      {!hydrated && loadFailed ? (
        <div className="flex flex-col items-center">
          <EmptyState
            icon={RefreshCw}
            hue="salmon"
            title="Could not load your quests"
            body="Something went wrong reaching the server. Your progress is safe."
            className="w-full"
          />
          <RetryButton onClick={() => void refresh()} />
        </div>
      ) : !hydrated ? (
        <p role="status" className="py-16 text-center text-[13px] text-[var(--ink-2)]">
          Loading quests...
        </p>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={Zap}
          hue="mint"
          title={filter === 'claimed' ? 'Nothing claimed yet' : 'Nothing here right now'}
          body={
            filter === 'claimed'
              ? 'Claimed quests collect here. Finish one to start the list.'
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
                  <QuestCard
                    key={quest.key}
                    quest={quest}
                    claiming={claiming === quest.key}
                    busy={claiming !== null}
                    onClaim={(key) => void claim(key)}
                  />
                ))}
              </div>
            </Section>
          );
        })
      )}

      {/* Work done outside North, checked by a reviewer before any XP is paid. */}
      <BonusSection />
    </Page>
  );
}

function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-3 rounded-full bg-[var(--active)] px-4 py-2 text-[12.5px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
    >
      Try again
    </button>
  );
}
