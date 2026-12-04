'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Bell, Settings, Trophy, Users, Zap } from 'lucide-react';
import { useIdentity } from '@/lib/app/identity';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { useMyAvatar } from '@/lib/avatar/useMyAvatar';
import { Meter } from '@/components/app/ui/Meter';
import { Explain } from '@/components/app/ui/Explain';
import { INK, PASTEL } from '@/components/app/ui/palette';
import { ActivityCard } from './ActivityCard';
import { useLoadStatus, type Snapshot } from '@/lib/dashboard/metrics';
import { BranchList } from './BranchList';

/**
 * The right rail: who you are, how far into this level you are, what is waiting
 * for you, and your day-by-day activity. Everything here is either the signed
 * in user's own data or a link - no invented follower counts, no placeholder
 * courses with fake ratings.
 */
export function ProfileRail({
  snap,
  activeBranch = null,
  onBranch,
}: {
  snap: Snapshot;
  /** The branch whose region of the painting is lit, shared with Your North. */
  activeBranch?: string | null;
  onBranch?: (id: string | null) => void;
}) {
  const { name, initial, signedIn } = useIdentity();
  const avatar = useMyAvatar(signedIn);
  const reduce = useReducedMotion();
  const ready = useLoadStatus() === 'ready';

  return (
    <motion.aside
      className="flex w-full flex-col rounded-[24px] p-5 pb-6 xl:mb-16"
      style={{ background: 'var(--panel-2)' }}
      initial={reduce ? false : { x: 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.45, delay: 0.1, ease: [0.21, 0.6, 0.35, 1] }}
    >
      {/* identity: one row, so the lists below start higher on the page */}
      <div className="flex items-center gap-3.5">
        {avatar ? (
          <div className="w-14 shrink-0">
            <BuiltAvatar value={avatar} size={56} />
          </div>
        ) : (
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[21px] font-extrabold"
            style={{ background: PASTEL.purple.fill, color: INK }}
          >
            {initial}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold leading-tight tracking-[-0.01em] text-[var(--ink)]">
            {name || 'Your profile'}
          </p>
          <p className="mt-0.5 text-[12px] font-semibold text-[var(--ink-2)]">
            {ready ? `Level ${snap.level} · ${snap.xp.toLocaleString()} xp` : '-'}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-[var(--ink-2)]">
          <Link href="/ping" aria-label="Inbox" title="Inbox" className="transition-colors hover:text-[var(--ink)]">
            <Bell size={18} strokeWidth={1.9} />
          </Link>
          <Link href="/settings" aria-label="Settings" title="Settings" className="transition-transform hover:rotate-45">
            <Settings size={18} strokeWidth={1.9} />
          </Link>
        </div>
      </div>

      {!signedIn && (
        <p className="mt-2 text-[11.5px] leading-[1.45] text-[var(--ink-3)]">
          You are browsing signed out. Progress is saved on this device only.
        </p>
      )}

      <div className="mt-4 rounded-[16px] bg-[var(--panel)] p-3.5 shadow-[0_1px_2px_rgba(27,25,23,0.04)]">
        <Meter
          value={ready ? snap.levelPct : 0}
          height={7}
          hue="purple"
          label={ready ? `Level ${snap.level}` : 'Level'}
          caption={ready ? `${snap.xpToNext} xp to level ${snap.level + 1}` : '-'}
        />
      </div>

      {/* what is waiting: whole sentences that lead somewhere */}
      <div className="mt-3 flex flex-col gap-2">
        <RailLink href="/spark" hue="mint" icon={Zap}>
          {!ready
            ? 'Loading your quests.'
            : snap.questsReady > 0
              ? `${snap.questsReady} quest${snap.questsReady === 1 ? ' is' : 's are'} finished. Claim the XP.`
              : `Quests (small goals) still hold ${snap.questXpAvailable} XP for you.`}
        </RailLink>
        <RailLink href="/trace/map" hue="salmon" icon={Trophy}>
          {!ready
            ? 'Loading your skills.'
            : snap.nodes.available.length === 0
              ? 'See which skill unlocks next.'
              : `${snap.nodes.available.length} skill${snap.nodes.available.length === 1 ? ' is' : 's are'} open to start now.`}
        </RailLink>
      </div>

      {/* branch progress - the honest version of "your courses". Below xl it sits under the painting instead. */}
      <div className="hidden xl:block">
        <p className="mt-5 flex items-center gap-1.5 text-[14px] font-bold tracking-[-0.01em] text-[var(--ink)]">
          Your branches
          <Explain text="The skill tree is split into branches. This is how much of each one you have proven." />
        </p>
        <BranchList branches={ready ? snap.branches : []} active={activeBranch} onActive={onBranch} />
      </div>

      <div className="mt-3">
        <ActivityCard />
      </div>

      <Link
        href="/huddle"
        className="mt-3 flex items-center gap-3 rounded-[16px] p-3.5 transition-transform hover:scale-[1.01]"
        style={{ background: 'var(--panel)' }}
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
          style={{ background: PASTEL.pink.fill, color: INK }}
        >
          <Users size={16} strokeWidth={2} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-[var(--ink)]">Find your flock</span>
          <span className="block text-[11.5px] text-[var(--ink-2)]">
            Rooms and chat with people on the same path
          </span>
        </span>
        <ArrowUpRight size={15} strokeWidth={2.2} className="shrink-0 text-[var(--ink-3)]" />
      </Link>
    </motion.aside>
  );
}

function RailLink({
  href,
  hue,
  icon: Icon,
  children,
}: {
  href: string;
  hue: 'mint' | 'salmon';
  icon: typeof Zap;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center gap-2.5 rounded-[16px] px-3 py-2.5 text-[12.5px] font-bold leading-[1.4] transition-transform hover:-translate-y-0.5 active:scale-[0.98] motion-reduce:transform-none"
      style={{ background: PASTEL[hue].fill, color: INK }}
    >
      <Icon size={16} strokeWidth={2.1} className="shrink-0" />
      <span className="min-w-0 flex-1">{children}</span>
      <ArrowUpRight size={15} strokeWidth={2.2} className="shrink-0" />
    </Link>
  );
}
