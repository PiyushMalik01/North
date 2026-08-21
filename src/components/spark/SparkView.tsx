'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarDays, Flame, Trophy, Zap } from 'lucide-react';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { Meter } from '@/components/app/ui/Meter';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { QuestCard } from './QuestCard';
import { quests, type QuestType } from '@/data/platform/spark';
import { useProgressStore } from '@/store/progressStore';
import { useSnapshot } from '@/lib/dashboard/metrics';

/**
 * spark — quests.
 *
 * The header used to be a lowercase display word and a dangling "1030 xp
 * available". A quest is only useful if you know when it resets and what it is
 * worth, so each group says so, and the rail keeps a running count of what you
 * can claim right now.
 */

const GROUPS: { type: QuestType; label: string; icon: typeof Flame; hint: string }[] = [
  {
    type: 'daily',
    label: 'Daily',
    icon: Flame,
    hint: 'Resets every day. These are what keep a streak alive.',
  },
  {
    type: 'weekly',
    label: 'Weekly',
    icon: CalendarDays,
    hint: 'Resets on Monday. Bigger asks, bigger XP.',
  },
  {
    type: 'milestone',
    label: 'Milestones',
    icon: Trophy,
    hint: 'One-offs. They stay until you finish them, however long that takes.',
  },
];

type Filter = 'all' | 'claimable' | 'open' | 'claimed';

export function SparkView() {
  const questSteps = useProgressStore((s) => s.questSteps);
  const claimedQuestIds = useProgressStore((s) => s.claimedQuestIds);
  const snap = useSnapshot();
  const [filter, setFilter] = useState<Filter>('all');

  const state = useMemo(() => {
    const claimable = quests.filter(
      (q) =>
        q.steps.every((s) => questSteps[`${q.id}:${s.id}`]) && !claimedQuestIds.includes(q.id),
    );
    const claimed = quests.filter((q) => claimedQuestIds.includes(q.id));
    const open = quests.filter(
      (q) => !claimedQuestIds.includes(q.id) && !claimable.includes(q),
    );
    return { claimable, claimed, open };
  }, [questSteps, claimedQuestIds]);

  const options: PillOption[] = [
    { value: 'all', label: 'All', count: quests.length },
    { value: 'claimable', label: 'Ready to claim', count: state.claimable.length },
    { value: 'open', label: 'In progress', count: state.open.length },
    { value: 'claimed', label: 'Claimed', count: state.claimed.length },
  ];

  const visible =
    filter === 'all'
      ? quests
      : filter === 'claimable'
        ? state.claimable
        : filter === 'open'
          ? state.open
          : state.claimed;

  return (
    <Page rail={<SparkRail snap={snap} claimable={state.claimable.length} />}>
      <PageHeader
        zone="spark"
        title="Quests"
        lead="Small goals that pay XP. They exist so a short session still counts for something — tick the steps as you do them, then claim."
      />

      <Pills
        options={options}
        value={filter}
        onChange={(v) => setFilter(v as Filter)}
        layoutId="spark-filter"
        ariaLabel="Filter quests"
        className="mb-5"
      />

      {visible.length === 0 ? (
        <EmptyState
          icon={Zap}
          hue="mint"
          title={filter === 'claimed' ? 'Nothing claimed yet' : 'Nothing here right now'}
          body={
            filter === 'claimed'
              ? 'Claimed quests collect here so you can see what you have banked. Finish one to start the list.'
              : 'Switch the filter to All to see every quest, including ones you have already finished.'
          }
          action={{ label: 'See all quests', href: '/spark' }}
        />
      ) : (
        GROUPS.map(({ type, label, icon: Icon, hint }) => {
          const group = visible.filter((q) => q.type === type);
          if (group.length === 0) return null;
          return (
            <Section
              key={type}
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
    </Page>
  );
}

function SparkRail({
  snap,
  claimable,
}: {
  snap: ReturnType<typeof useSnapshot>;
  claimable: number;
}) {
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.mint.fill, color: INK }}>
        <p
          className="text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Waiting for you
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {claimable}
          <span className="ml-1.5 text-[14px] font-bold">
            quest{claimable === 1 ? '' : 's'} ready
          </span>
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          {claimable > 0
            ? 'You have done the work. Claiming banks the XP against your level.'
            : `${snap.questXpAvailable} xp is still sitting in quests you have not finished.`}
        </p>
      </div>

      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">Streak</p>
        <p className="mt-1 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          {snap.activeToday
            ? `Today already counts. You are ${snap.streak} day${snap.streak === 1 ? '' : 's'} in.`
            : 'Nothing logged today. A daily quest is the fastest way to keep the streak.'}
        </p>
        <div className="mt-3">
          <Meter
            value={(snap.weekActiveDays / 7) * 100}
            hue="gold"
            height={6}
            caption={`${snap.weekActiveDays} of the last 7 days active`}
          />
        </div>
      </div>

      <Link
        href="/trace"
        className="rounded-[24px] p-[18px] transition-transform hover:scale-[1.01]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <p className="text-[13px] font-bold text-[var(--ink)]">Quests need something to do</p>
        <p className="mt-1 text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
          Most steps point back at a course or an assessment. Your path is where they live.
        </p>
      </Link>
    </>
  );
}
