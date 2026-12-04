'use client';

import { motion } from 'framer-motion';
import { useIdentity } from '@/lib/app/identity';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { useMyAvatar } from '@/lib/avatar/useMyAvatar';
import type { useSnapshot } from '@/lib/dashboard/metrics';
import { Meter } from '@/components/app/ui/Meter';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { Pending } from './StreakPanel';

type Snap = ReturnType<typeof useSnapshot>;

/** The profile banner: who you are, your level, and three headline figures. */
export function HaloHero({ snap, gleams }: { snap: Snap; gleams: number | null }) {
  const { name, initial, signedIn } = useIdentity();
  const avatar = useMyAvatar(signedIn);
  const ready = snap.status === 'ready';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.21, 0.6, 0.35, 1] }}
      className="flex flex-col gap-5 rounded-[24px] p-5 sm:flex-row sm:items-center"
      style={{ background: PASTEL.purple.fill, color: INK }}
    >
      {avatar ? (
        <BuiltAvatar value={avatar} size={72} />
      ) : (
        <span
          className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full bg-white text-[27px] font-extrabold"
          style={{ color: INK }}
        >
          {initial}
        </span>
      )}

      <div className="min-w-0 flex-1">
        <h2 className="text-[24px] font-extrabold leading-tight tracking-[-0.01em]">
          {name || 'Your profile'}
        </h2>
        <p className="mt-0.5 text-[13px] font-bold" style={{ color: inkAlpha(0.6) }}>
          Level {snap.level} · {snap.xp.toLocaleString()} xp
        </p>
        <div className="mt-3 max-w-[380px]">
          <Meter
            value={snap.levelPct}
            on="ink"
            caption={`${snap.xpToNext} xp to level ${snap.level + 1}`}
          />
        </div>
      </div>

      <dl className="flex shrink-0 gap-6">
        <HeroStat value={ready ? snap.nodes.done : <Pending status={snap.status} />} label={`of ${snap.nodes.total} skills`} />
        <HeroStat value={ready ? snap.streak : <Pending status={snap.status} />} label="day streak" />
        <HeroStat value={gleams ?? <Pending status={snap.status === 'failed' ? 'failed' : 'loading'} />} label="gleams" />
      </dl>
    </motion.section>
  );
}

function HeroStat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div>
      <dd className="text-[24px] font-extrabold leading-none tabular-nums">{value}</dd>
      <dt className="mt-1 text-[10px] font-bold uppercase tracking-[0.06em]" style={{ color: inkAlpha(0.55) }}>
        {label}
      </dt>
    </div>
  );
}
