'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Trophy, Medal, Flame, Crown } from 'lucide-react';
import { Card, CardLabel } from '@/components/nest/cards/Card';
import { container, item } from '@/components/nest/cards/motion';
import { cn } from '@/lib/utils';
import type { LeaderboardResponse, StandingRow } from '@/app/api/leaderboard/route';

type Range = 'all-time' | 'this-week';

function initials(name: string) {
  return name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

function Avatar({ name, you }: { name: string; you: boolean }) {
  return (
    <div
      className={cn(
        'grid h-10 w-10 shrink-0 place-items-center rounded-full border text-sm font-semibold',
        you
          ? 'border-[color-mix(in_srgb,var(--brand-blue)_60%,transparent)] bg-[color-mix(in_srgb,var(--brand-blue)_18%,transparent)] text-[var(--text-primary)]'
          : 'border-[color-mix(in_srgb,var(--scene-card-border)_80%,transparent)] bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)] text-[var(--text-secondary)]'
      )}
    >
      {initials(name)}
    </div>
  );
}

function RankMedal({ rank }: { rank: number }) {
  if (rank === 1) return <Crown size={16} className="text-amber-400" />;
  if (rank === 2) return <Medal size={16} className="text-slate-400" />;
  if (rank === 3) return <Medal size={16} className="text-amber-700" />;
  return <span className="w-4 text-center text-xs text-[var(--text-muted)]">{rank}</span>;
}

function Row({ user, range }: { user: StandingRow; range: Range }) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 px-5 py-3 transition-colors',
        user.you &&
          'bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)] outline outline-1 outline-[color-mix(in_srgb,var(--brand-blue)_40%,transparent)]'
      )}
    >
      <div className="flex w-6 shrink-0 justify-center">
        <RankMedal rank={user.rank} />
      </div>
      <Avatar name={user.name} you={user.you} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-medium text-[var(--text-primary)]">
            {user.name}
          </span>
          {user.you && (
            <span className="rounded-full bg-[color-mix(in_srgb,var(--brand-blue)_25%,transparent)] px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-[var(--brand-blue)]">
              you
            </span>
          )}
        </div>
        <p className="text-[11px] text-[var(--text-muted)]">lv {user.level}</p>
      </div>
      <div className="flex items-center gap-1 text-xs text-[var(--text-secondary)]">
        <Flame size={12} className="text-orange-400" />
        <span>{user.streak}d</span>
      </div>
      <div className="flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
        <Trophy size={11} className="text-[var(--text-muted)]" />
        <span>
          {user.xp.toLocaleString()}
          {range === 'this-week' && ' this week'}
        </span>
      </div>
    </div>
  );
}

/**
 * perch — the standings.
 *
 * Real users, ranked by real XP, and only those who opted in. The old board
 * ranked eight fabricated people from the admin mock file and decided which row
 * was "you" by comparing against a hardcoded email address.
 */
export default function PerchView() {
  const [range, setRange] = useState<Range>('all-time');
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loadedRange, setLoadedRange] = useState<Range | null>(null);

  // Derived rather than a `loading` state set at the top of the effect, which
  // would write state synchronously during render.
  const loading = loadedRange !== range;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const body = await fetch(`/api/leaderboard?range=${range}`)
        .then((res) => (res.ok ? (res.json() as Promise<LeaderboardResponse>) : null))
        .catch(() => null);
      if (cancelled) return;
      if (body) setData(body);
      setLoadedRange(range);
    })();
    return () => {
      cancelled = true;
    };
  }, [range]);

  const standings = data?.standings ?? [];
  const top3 = standings.slice(0, 3);
  const podiumOrder = top3.length >= 3 ? [top3[1], top3[0], top3[2]] : top3;
  const podiumHeights = ['h-20', 'h-28', 'h-16'];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-8"
    >
      <motion.div variants={item} className="mb-6">
        <h1 className="font-[family-name:var(--font-oswald)] text-5xl font-bold lowercase tracking-tight text-[var(--text-primary)] sm:text-6xl">
          perch
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">the standings</p>
      </motion.div>

      <motion.div variants={item} className="mb-8 flex gap-2">
        {(['all-time', 'this-week'] as Range[]).map((r) => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={cn(
              'rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-widest transition-colors',
              range === r
                ? 'border-[var(--brand-blue)] bg-[color-mix(in_srgb,var(--brand-blue)_18%,transparent)] text-[var(--text-primary)]'
                : 'border-[var(--scene-card-border)] bg-transparent text-[var(--text-secondary)] hover:border-[color-mix(in_srgb,var(--text-primary)_30%,transparent)]'
            )}
          >
            {r}
          </button>
        ))}
      </motion.div>

      {data && !data.optedIn && (
        <motion.div variants={item} className="mb-6">
          <Card>
            <p className="text-sm text-[var(--text-primary)]">You are not on the board.</p>
            <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
              Standings are opt-in. Turn them on in{' '}
              <Link href="/settings" className="underline underline-offset-4">
                settings
              </Link>{' '}
              to appear here.
            </p>
          </Card>
        </motion.div>
      )}

      {top3.length >= 3 && (
        <motion.div variants={item} className="mb-8">
          <CardLabel className="mb-4">top 3</CardLabel>
          <div className="flex items-end justify-center gap-3">
            {podiumOrder.map((u, idx) => (
              <div key={u.id} className="flex flex-col items-center gap-2">
                <Avatar name={u.name} you={u.you} />
                <p className="max-w-[80px] truncate text-center text-xs font-medium text-[var(--text-primary)]">
                  {u.name.split(' ')[0]}
                </p>
                <p className="text-[10px] text-[var(--text-secondary)]">
                  {range === 'this-week' ? `${u.xp.toLocaleString()} xp` : `${u.xp.toLocaleString()} xp`}
                </p>
                <div
                  className={cn(
                    'flex w-20 flex-col items-center justify-start rounded-t-lg pt-2',
                    podiumHeights[idx],
                    idx === 1
                      ? 'bg-[color-mix(in_srgb,var(--brand-blue)_22%,transparent)]'
                      : 'bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)]'
                  )}
                >
                  <RankMedal rank={u.rank} />
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <motion.div variants={item}>
        <Card padded={false}>
          {loading && <div className="h-40 animate-pulse rounded-2xl" />}

          {!loading && standings.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-[var(--text-muted)]">
              Nobody is on the board yet. Standings are opt-in, so it fills up as people join in.
            </p>
          )}

          <div className="divide-y divide-[color-mix(in_srgb,var(--scene-card-border)_60%,transparent)]">
            {standings.map((u) => (
              <Row key={u.id} user={u} range={range} />
            ))}
            {data?.me && (
              <>
                <div className="px-5 py-2 text-center text-[11px] text-[var(--text-muted)]">···</div>
                <Row user={data.me} range={range} />
              </>
            )}
          </div>
        </Card>
        <p className="mt-3 text-center text-[11px] text-[var(--text-muted)]">
          standings are opt-in — only consenting users appear here
        </p>
      </motion.div>
    </motion.div>
  );
}
