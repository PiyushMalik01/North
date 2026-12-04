'use client';

import { useState, useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Page } from '@/components/app/ui/Page';
import { useSnapshot, formatMinutes } from '@/lib/dashboard/metrics';
import { greetingFor, useIdentity } from '@/lib/app/identity';
import { StatTiles } from './StatTiles';
import { CourseShelf } from './CourseShelf';
import { ProfileRail } from './ProfileRail';
import { NextStep, NextStepPlaceholder } from './NextStep';
import { BranchList } from './BranchList';
import { YourNorth } from './YourNorth';
import { TodayPanel } from './TodayPanel';
import { RunPanel } from './RunPanel';
import { FirstRun } from './FirstRun';
import { ProgressFailed } from './ProgressFailed';

/** Time of day never changes under us mid-session, so there is nothing to subscribe to. */
const subscribeNever = () => () => {};
const greetingOnServer = () => 'Welcome back';

/**
 * nest - the home dashboard.
 *
 * The layout is the reference's: one content column plus a profile rail. What
 * changed is everything inside it. Every figure now comes from
 * `useSnapshot()`, so the dashboard cannot claim a streak the learner has not
 * run or a course they have not started, and a brand new account gets an honest
 * "here is where to begin" screen instead of somebody else's statistics.
 */
export function NestDashboard() {
  const snap = useSnapshot();
  const { greetName } = useIdentity();
  const reduce = useReducedMotion();
  // The painting and the rail's branch list name the same regions, so one id lights both.
  const [activeBranch, setActiveBranch] = useState<string | null>(null);

  // Time of day is client-only, so the server renders a stable greeting and the
  // client settles to the real one. `useSyncExternalStore` is how the rest of
  // this codebase does client-only values without a hydration mismatch.
  const greeting = useSyncExternalStore(subscribeNever, greetingFor, greetingOnServer);

  return (
    <Page rail={<ProfileRail snap={snap} activeBranch={activeBranch} onBranch={setActiveBranch} />}>
      <motion.div
        initial={reduce ? false : { y: 14, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.21, 0.6, 0.35, 1] }}
      >
        <h1 className="text-[28px] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--ink)] sm:text-[32px]">
          {greeting}, {greetName}
        </h1>
        <p className="mt-2 max-w-[62ch] text-[14px] leading-[1.55] text-[var(--ink-2)]">
          {summarise(snap)}
        </p>
      </motion.div>

      {/* The card's fallback is a first-run guess, wrong for a learner whose progress is not here yet. */}
      <YourNorth snap={snap} active={activeBranch} onActive={setActiveBranch}>
        {snap.status === 'ready' ? <NextStep snap={snap} /> : <NextStepPlaceholder failed={snap.status === 'failed'} />}
      </YourNorth>

      {snap.status === 'ready' && (
        <section aria-label="Your branches" className="xl:hidden">
          <h2 className="mt-4 text-[14px] font-bold text-[var(--ink)]">Your branches</h2>
          <BranchList branches={snap.branches} active={activeBranch} onActive={setActiveBranch} />
        </section>
      )}

      {snap.status === 'failed' && <ProgressFailed />}

      <TodayPanel />
      <RunPanel />

      {snap.status === 'ready' && snap.isNewcomer ? (
        // FirstRun explains the loop and hands over three beginner picks. The
        // full shelf still follows it, so the catalog is reachable from the
        // dashboard on day one rather than only after the first course.
        <FirstRun snap={snap} />
      ) : (
        <StatTiles snap={snap} />
      )}

      <CourseShelf snap={snap} />
    </Page>
  );
}

/** One sentence of orientation, true for this learner today. */
function summarise(snap: ReturnType<typeof useSnapshot>): string {
  if (snap.status === 'loading') return 'Loading your progress.';
  if (snap.status === 'failed') return 'Your progress is not available right now.';
  if (snap.isNewcomer) {
    return `Nothing on your record yet. Your library has ${snap.courses.all.length} courses and your path has ${snap.nodes.total} skills. Here is how to start.`;
  }

  const parts: string[] = [];
  parts.push(
    snap.streak > 0
      ? `You are ${snap.streak} day${snap.streak === 1 ? '' : 's'} into a streak`
      : 'No streak running yet',
  );
  parts.push(
    `${snap.nodes.done} of ${snap.nodes.total} skills proven by passing their test`,
  );
  if (snap.weekTotal.minutes > 0) {
    parts.push(`${formatMinutes(snap.weekTotal.minutes)} studied this week`);
  }
  return `${parts.join(', ')}.`;
}
