'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Bell, Settings, Trophy, Users, Zap } from 'lucide-react';
import { useIdentity } from '@/lib/app/identity';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { useMyAvatar } from '@/lib/avatar/useMyAvatar';
import { Meter } from '@/components/app/ui/Meter';
import { Explain } from '@/components/app/ui/Explain';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { ActivityCard } from './ActivityCard';
import { useLoadStatus, type Snapshot } from '@/lib/dashboard/metrics';

/**
 * The right rail: who you are, how far into this level you are, what is waiting
 * for you, and your day-by-day activity. Everything here is either the signed
 * in user's own data or a link - no invented follower counts, no placeholder
 * courses with fake ratings.
 */
export function ProfileRail({ snap }: { snap: Snapshot }) {
  const { name, initial, signedIn } = useIdentity();
  const avatar = useMyAvatar(signedIn);
  const reduce = useReducedMotion();
  const ready = useLoadStatus() === 'ready';

  return (
    <motion.aside
      className="flex w-full flex-col rounded-[24px] p-5"
      style={{ background: 'var(--panel-2)' }}
      initial={reduce ? false : { x: 20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.45, delay: 0.1, ease: [0.21, 0.6, 0.35, 1] }}
    >
      <div className="flex items-center justify-between">
        <Link
          href="/ping"
          aria-label="Inbox"
          title="Inbox"
          className="text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
        >
          <Bell size={18} strokeWidth={1.9} />
        </Link>
        <Link
          href="/settings"
          aria-label="Settings"
          title="Settings"
          className="text-[var(--ink-2)] transition-transform hover:rotate-45"
        >
          <Settings size={18} strokeWidth={1.9} />
        </Link>
      </div>

      {/* identity */}
      {avatar ? (
        <div className="mx-auto mt-1 w-[72px]">
          <BuiltAvatar value={avatar} size={72} />
        </div>
      ) : (
        <div
          className="mx-auto mt-1 flex h-[72px] w-[72px] items-center justify-center rounded-full text-[25px] font-extrabold"
          style={{ background: PASTEL.purple.fill, color: INK }}
        >
          {initial}
        </div>
      )}
      <p className="mt-3 text-center text-[18px] font-bold text-[var(--ink)]">
        {name || 'Your profile'}
      </p>
      <p className="mt-0.5 text-center text-[12px] font-semibold text-[var(--ink-2)]">
        {ready ? `Level ${snap.level} · ${snap.xp.toLocaleString()} xp` : '-'}
      </p>

      {!signedIn && (
        <p className="mt-2 text-center text-[11.5px] leading-[1.45] text-[var(--ink-3)]">
          You are browsing signed out. Progress is saved on this device only.
        </p>
      )}

      <div className="mt-4 rounded-[16px] p-3.5" style={{ background: 'var(--panel)' }}>
        <Meter
          value={ready ? snap.levelPct : 0}
          height={7}
          hue="purple"
          label={ready ? `Level ${snap.level}` : 'Level'}
          caption={ready ? `${snap.xpToNext} xp to level ${snap.level + 1}` : '-'}
        />
      </div>

      {/* what is waiting */}
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <RailStat
          href="/spark"
          hue="mint"
          icon={Zap}
          value={!ready ? '-' : snap.questsReady > 0 ? snap.questsReady : snap.questXpAvailable}
          label={
            snap.questsReady > 0
              ? snap.questsReady === 1
                ? 'quest ready'
                : 'quests ready'
              : 'xp in quests'
          }
          hint={
            snap.questsReady > 0
              ? 'You have finished every step of these quests. Claim them to bank the XP.'
              : 'XP you could still earn from quests you have not claimed yet.'
          }
        />
        <RailStat
          href="/trace/map"
          hue="salmon"
          icon={Trophy}
          value={ready ? snap.nodes.available.length : '-'}
          label={snap.nodes.available.length === 1 ? 'skill open' : 'skills open'}
          hint="Nodes on your skill path whose prerequisites are all done, so you can start them right now."
        />
      </div>

      <div className="mt-3">
        <ActivityCard />
      </div>

      {/* branch progress - the honest version of "your courses" */}
      <p className="mt-5 flex items-center gap-1.5 text-[13.5px] font-bold text-[var(--ink)]">
        Your branches
        <Explain text="The skill tree is split into branches. This is how much of each one you have proven." />
      </p>
      <div className="mt-2.5 flex flex-col gap-3 rounded-[16px] p-3.5" style={{ background: 'var(--panel)' }}>
        {(ready ? snap.branches : []).map((b) => (
          <Meter
            key={b.id}
            value={b.pct}
            hue={b.pct === 100 ? 'mint' : 'blue'}
            height={5}
            label={b.name}
            caption={`${b.done}/${b.total}`}
          />
        ))}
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

function RailStat({
  href,
  hue,
  icon: Icon,
  value,
  label,
  hint,
}: {
  href: string;
  hue: 'mint' | 'salmon';
  icon: typeof Zap;
  value: number | string;
  label: string;
  hint: string;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col justify-between rounded-[16px] p-3 transition-transform hover:scale-[1.02]"
      style={{ background: PASTEL[hue].fill, color: INK }}
    >
      <Icon size={16} strokeWidth={2.1} />
      <span className="mt-3 block text-[20px] font-extrabold leading-none tabular-nums">
        {value}
      </span>
      <span
        className="mt-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.06em]"
        style={{ color: inkAlpha(0.55) }}
      >
        {label}
        <Explain text={hint} on="ink" />
      </span>
    </Link>
  );
}
