'use client';

import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Flame, Trophy, Zap } from 'lucide-react';
import { adminUsers } from '@/data/platform/admin';
import { useProgressStore, levelFromXp } from '@/store/progressStore';
import { useIdentity } from '@/lib/app/identity';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { Explain } from '@/components/app/ui/Explain';
import { INK, PASTEL, hueOf, inkAlpha } from '@/components/app/ui/palette';
import { cn } from '@/lib/utils';

/**
 * perch - the standings.
 *
 * The two filters used to be "all-time" and "this-week", but the second one
 * sorted by streak length, which is not a week of anything. They now say what
 * they actually rank by. The podium was also drawn out of order and detached
 * from its bars; it is rebuilt so second, first and third read left to right at
 * descending heights, with your own row always reachable.
 */

type SortKey = 'xp' | 'streak';

const SORTS: (PillOption & { value: SortKey })[] = [
  { value: 'xp', label: 'By total XP' },
  { value: 'streak', label: 'By streak' },
];

/** The seeded demo account this device stands in for when signed out. */
const DEMO_EMAIL = 'piyush@north.dev';

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

export default function PerchView() {
  const myXp = useProgressStore((s) => s.xp);
  const myStreak = useProgressStore((s) => s.streakDays);
  const { name } = useIdentity();
  const [sort, setSort] = useState<SortKey>('xp');

  const standings = useMemo(() => {
    const active = adminUsers
      .filter((u) => u.status === 'active' && u.role === 'student')
      .map((u) => ({ ...u, you: false }));

    // Your own row always carries your real numbers, never the seed's.
    active.push({
      id: 'you',
      name: name || 'You',
      email: DEMO_EMAIL,
      role: 'student' as const,
      level: levelFromXp(myXp),
      xp: myXp,
      streak: myStreak,
      status: 'active' as const,
      joined: '',
      lastActive: 'now',
      you: true,
    });

    const sorted = [...active].sort((a, b) =>
      sort === 'streak' ? b.streak - a.streak || b.xp - a.xp : b.xp - a.xp || b.streak - a.streak,
    );

    return sorted.map((u, i) => ({ ...u, rank: i + 1 }));
  }, [sort, myXp, myStreak, name]);

  const me = standings.find((u) => u.you);
  const unit = sort === 'streak' ? 'day streak' : 'xp';
  const top3: PodiumEntry[] = standings.slice(0, 3).map((u) => ({
    id: u.id,
    name: u.name,
    you: u.you,
    score: sort === 'streak' ? u.streak : u.xp,
  }));

  return (
    <Page rail={<PerchRail me={me} total={standings.length} sort={sort} />}>
      <PageHeader
        zone="perch"
        title="Where you stand"
        lead="Ranked against other students on North. This is opt-in and it changes nothing about your learning - it is here because some people go faster with a scoreboard."
      />

      <Pills
        options={SORTS}
        value={sort}
        onChange={(v) => setSort(v as SortKey)}
        layoutId="perch-sort"
        ariaLabel="Sort the leaderboard"
        className="mb-6"
      />

      {top3.length === 3 && <Podium top3={top3} unit={unit} />}

      <ol className="mt-6 overflow-hidden rounded-[24px]" style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}>
        {standings.map((u, i) => (
          <li
            key={u.id}
            className={cn(
              'flex items-center gap-3 px-4 py-3',
              i > 0 && 'border-t border-[var(--line)]',
              u.you && 'on-pastel',
            )}
            style={u.you ? { background: PASTEL.gold.wash } : undefined}
          >
            <span
              className="w-6 shrink-0 text-center text-[13px] font-extrabold tabular-nums"
              style={{ color: u.rank <= 3 ? 'var(--ink)' : 'var(--ink-3)' }}
            >
              {u.rank}
            </span>
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-bold"
              style={{ background: PASTEL[hueOf(u.name)].fill, color: INK }}
            >
              {initials(u.name)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-2">
                <span className="truncate text-[13.5px] font-bold text-[var(--ink)]">{u.name}</span>
                {u.you && (
                  <span
                    className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{ background: 'var(--active)', color: 'var(--active-fg)' }}
                  >
                    you
                  </span>
                )}
              </span>
              <span className="block text-[11.5px] text-[var(--ink-3)]">Level {u.level}</span>
            </span>
            <span className="flex shrink-0 items-center gap-4">
              <span className="flex items-center gap-1.5 text-[12px] font-semibold tabular-nums text-[var(--ink-2)]">
                <Flame size={12} strokeWidth={2.2} />
                {u.streak}d
              </span>
              <span className="flex w-[74px] items-center justify-end gap-1.5 text-[13px] font-extrabold tabular-nums text-[var(--ink)]">
                <Zap size={12} strokeWidth={2.4} />
                {u.xp.toLocaleString()}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Page>
  );
}

interface PodiumEntry {
  id: string;
  name: string;
  you: boolean;
  score: number;
}

function Podium({ top3, unit }: { top3: PodiumEntry[]; unit: string }) {
  const reduce = useReducedMotion();
  // Left to right: silver, gold, bronze - the shape everybody already reads.
  const order = [
    { u: top3[1], place: 2, height: 96, hue: 'blue' as const },
    { u: top3[0], place: 1, height: 132, hue: 'gold' as const },
    { u: top3[2], place: 3, height: 72, hue: 'salmon' as const },
  ];

  return (
    <div
      className="rounded-[24px] px-4 pt-5"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="mx-auto flex max-w-[520px] items-end justify-center gap-3">
        {order.map(({ u, place, height, hue }) => (
          <div key={u.id} className="flex min-w-0 flex-1 flex-col items-center">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full text-[15px] font-bold"
              style={{ background: PASTEL[hueOf(u.name)].fill, color: INK }}
            >
              {initials(u.name)}
            </span>
            <span className="mt-2 max-w-full truncate text-[12.5px] font-bold text-[var(--ink)]">
              {u.you ? 'You' : u.name.split(' ')[0]}
            </span>
            <span className="text-[11.5px] font-semibold tabular-nums text-[var(--ink-2)]">
              {u.score.toLocaleString()} {unit}
            </span>
            <motion.div
              className="mt-2.5 flex w-full items-start justify-center rounded-t-[16px] pt-2.5"
              style={{ background: PASTEL[hue].fill, color: INK }}
              initial={reduce ? false : { height: 0 }}
              animate={{ height }}
              transition={{ type: 'spring', stiffness: 200, damping: 26, delay: 0.1 }}
            >
              <span className="text-[20px] font-extrabold leading-none">{place}</span>
            </motion.div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PerchRail({
  me,
  total,
  sort,
}: {
  me?: { rank: number; xp: number; streak: number };
  total: number;
  sort: SortKey;
}) {
  const ahead = me ? me.rank - 1 : 0;
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.gold.fill, color: INK }}>
        <p
          className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          Your rank
          <Explain
            on="ink"
            text={
              sort === 'streak'
                ? 'Ranked by how many days in a row you have been active.'
                : 'Ranked by total XP earned since you joined.'
            }
          />
        </p>
        <p className="mt-2 text-[30px] font-extrabold leading-none tabular-nums">
          #{me?.rank ?? '-'}
          <span className="ml-1.5 text-[14px] font-bold">of {total}</span>
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          {ahead === 0
            ? 'Nobody is ahead of you.'
            : `${ahead} student${ahead === 1 ? ' is' : 's are'} ahead. The gap is XP, and XP only comes from finishing things.`}
        </p>
      </div>

      <div
        className="flex items-start gap-2.5 rounded-[24px] p-[18px]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <Trophy size={16} strokeWidth={2} className="mt-0.5 shrink-0 text-[var(--ink-3)]" />
        <p className="text-[11.5px] leading-[1.5] text-[var(--ink-2)]">
          Rank is a side effect, not the goal. Nothing here is unlocked by placing high, and you can
          hide yourself from the board in settings whenever it stops being useful.
        </p>
      </div>
    </>
  );
}
