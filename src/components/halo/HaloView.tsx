'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Download, Flame, Info } from 'lucide-react';
import { useIdentity } from '@/lib/app/identity';
import { BuiltAvatar } from '@/components/avatar/BuiltAvatar';
import { useMyAvatar } from '@/lib/avatar/useMyAvatar';
import { useSnapshot, formatMinutes } from '@/lib/dashboard/metrics';
import { earnedGleams } from '@/lib/platform/gleam-rules';
import { activeCount, lastDays } from '@/lib/platform/activity';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Meter } from '@/components/app/ui/Meter';
import { Explain } from '@/components/app/ui/Explain';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { GleamGrid } from './GleamGrid';
import { TrailList } from './TrailList';
import { StreakGrid } from './StreakGrid';
import { useActivityLog } from '@/lib/activity/useActivity';

/**
 * halo — your record.
 *
 * Previously a grey page built on a mock player: a fixed streak calendar, a
 * radar of five invented traits, and a trail of five events that had never
 * happened. Everything here is derived from real progress, and the two traits
 * North genuinely cannot measure yet are named as missing rather than drawn at
 * a flattering value.
 */
export function HaloView() {
  const snap = useSnapshot();
  const { events, activity, today } = useActivityLog();
  const { name, initial, signedIn } = useIdentity();
  const avatar = useMyAvatar(signedIn);

  const gleamStates = earnedGleams(snap);
  const earned = gleamStates.filter((g) => g.earned).length;

  return (
    <Page rail={<HaloRail snap={snap} activeDays={activeCount(activity, lastDays(30, today))} />}>
      <PageHeader
        zone="halo"
        title="Your record"
        lead="Everything North can vouch for: skills proven, time put in, and the badges that came out of it. This is what a crest will export."
      />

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
          <HeroStat value={snap.nodes.done} label={`of ${snap.nodes.total} skills`} />
          <HeroStat value={snap.streak} label="day streak" />
          <HeroStat value={earned} label="gleams" />
        </dl>
      </motion.section>

      <div className="mt-4 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <StreakGrid />
        <HowYouLearn snap={snap} activeDays={activeCount(activity, lastDays(30, today))} />
      </div>

      <div className="mt-3.5">
        <GleamGrid states={gleamStates} />
      </div>

      <div className="mt-3.5">
        <TrailList events={events} />
      </div>

      <section
        className="mt-3.5 flex flex-col gap-4 rounded-[24px] p-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ background: 'var(--panel-2)' }}
      >
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-3)]">
            crest
          </p>
          <p className="mt-1 text-[15px] font-bold text-[var(--ink)]">
            Your exportable skill passport
          </p>
          <p className="mt-1 max-w-[52ch] text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
            A verifiable page holding every skill you have proven and every assessment you have
            passed, shareable with a recruiter. It is in build — nothing you earn now is lost.
          </p>
        </div>
        <span
          className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[12.5px] font-bold"
          style={{ background: 'var(--panel)', color: 'var(--ink-3)' }}
        >
          <Download size={14} strokeWidth={2.2} />
          Not available yet
        </span>
      </section>
    </Page>
  );
}

function HeroStat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <dd className="text-[24px] font-extrabold leading-none tabular-nums">{value}</dd>
      <dt
        className="mt-1 text-[10px] font-bold uppercase tracking-[0.06em]"
        style={{ color: inkAlpha(0.55) }}
      >
        {label}
      </dt>
    </div>
  );
}

/**
 * The three things North can honestly say about how somebody learns. The two
 * traits it cannot measure yet are listed as such rather than being invented.
 */
function HowYouLearn({
  snap,
  activeDays,
}: {
  snap: ReturnType<typeof useSnapshot>;
  activeDays: number;
}) {
  const started = snap.courses.inProgress.length + snap.courses.completed.length;
  const followThrough =
    started > 0 ? Math.round((snap.courses.completed.length / started) * 100) : 0;
  const deepNodes = snap.branches.reduce((sum, b) => sum + b.done, 0);
  const depth = snap.nodes.total ? Math.round((deepNodes / snap.nodes.total) * 100) : 0;

  return (
    <section
      className="flex flex-col rounded-[24px] p-5"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <h2 className="text-[15px] font-bold text-[var(--ink)]">How you learn</h2>
      <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
        Three measures North can back with evidence.
      </p>

      <div className="mt-4 flex flex-col gap-4">
        <Trait
          label="Consistency"
          value={Math.round((activeDays / 30) * 100)}
          caption={`${activeDays} of the last 30 days`}
          hint="How often you show up. Any finished lesson, assessment or quest makes a day count."
          hue="gold"
        />
        <Trait
          label="Depth"
          value={depth}
          caption={`${snap.nodes.done} of ${snap.nodes.total} skills proven`}
          hint="How much of the skill tree you have actually proven, rather than just read."
          hue="purple"
        />
        <Trait
          label="Follow-through"
          value={followThrough}
          caption={
            started === 0
              ? 'No courses started yet'
              : `${snap.courses.completed.length} finished of ${started} started`
          }
          hint="Of the courses you open, how many you finish. Starting things is easy; this is the hard one."
          hue="mint"
        />
      </div>

      <p className="mt-auto flex items-start gap-2 pt-4 text-[11.5px] leading-[1.45] text-[var(--ink-3)]">
        <Info size={13} strokeWidth={2.2} className="mt-0.5 shrink-0" />
        Collaboration and clarity are not scored yet. North will not show a number it cannot
        evidence.
      </p>
    </section>
  );
}

function Trait({
  label,
  value,
  caption,
  hint,
  hue,
}: {
  label: string;
  value: number;
  caption: string;
  hint: string;
  hue: 'gold' | 'purple' | 'mint';
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="flex items-center gap-1.5 text-[13px] font-bold text-[var(--ink)]">
          {label}
          <Explain text={hint} />
        </span>
        <span className="text-[12px] font-semibold tabular-nums text-[var(--ink-2)]">{value}%</span>
      </div>
      <Meter value={value} hue={hue} height={7} caption={caption} />
    </div>
  );
}

function HaloRail({
  snap,
  activeDays,
}: {
  snap: ReturnType<typeof useSnapshot>;
  activeDays: number;
}) {
  return (
    <>
      <div className="rounded-[24px] p-[18px]" style={{ background: PASTEL.gold.fill, color: INK }}>
        <p
          className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em]"
          style={{ color: inkAlpha(0.55) }}
        >
          <Flame size={12} strokeWidth={2.4} />
          Best streak
        </p>
        <p className="mt-2 text-[26px] font-extrabold leading-none tabular-nums">
          {snap.bestStreak}
          <span className="ml-1.5 text-[14px] font-bold">days</span>
        </p>
        <p className="mt-2.5 text-[12px] leading-[1.5]" style={{ color: inkAlpha(0.66) }}>
          {snap.streak === snap.bestStreak && snap.streak > 0
            ? 'This is your best run so far, and it is still going.'
            : snap.bestStreak === 0
              ? 'No streak yet. It starts the first day you finish anything.'
              : `You are on ${snap.streak} now. Your record is ${snap.bestStreak}.`}
        </p>
      </div>

      <div className="rounded-[24px] p-[18px]" style={{ background: 'var(--panel-2)' }}>
        <p className="text-[13.5px] font-bold text-[var(--ink)]">Time on North</p>
        <p className="mt-2 text-[24px] font-extrabold leading-none tabular-nums text-[var(--ink)]">
          {formatMinutes(snap.materials.minutesDone)}
        </p>
        <p className="mt-1.5 text-[12px] leading-[1.5] text-[var(--ink-2)]">
          Added up from the length of every lesson you have ticked off. Active on {activeDays} of
          the last 30 days.
        </p>
      </div>

      <Link
        href="/trace/map"
        className="rounded-[24px] p-[18px] transition-transform hover:scale-[1.01]"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
        <p className="text-[13px] font-bold text-[var(--ink)]">
          {snap.nodes.total - snap.nodes.done} skills still unproven
        </p>
        <p className="mt-1 text-[11.5px] leading-[1.45] text-[var(--ink-2)]">
          Open the map to see which ones are within reach right now.
        </p>
      </Link>
    </>
  );
}
