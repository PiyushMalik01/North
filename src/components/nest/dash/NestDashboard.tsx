'use client';

import { useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useSession } from 'next-auth/react';
import { useDashboard } from '@/lib/dashboard/useDashboard';
import { StatTiles } from './StatTiles';
import { CourseShelf } from './CourseShelf';
import { ProfileRail } from './ProfileRail';

const subscribeNoop = () => () => {};
const getGreeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
const getServerGreeting = () => 'Welcome back';

/**
 * Build the sub-heading from what the user has actually done.
 *
 * It used to be a fixed sentence: "You are on a 7-day streak and about 40
 * minutes from your next unlock", shown to everyone including people who had
 * just signed up.
 */
function subheading(data: ReturnType<typeof useDashboard>['data']): string {
  if (!data) return 'Pulling your progress together…';

  const parts: string[] = [];
  if (data.streak.current > 0) {
    parts.push(
      `You are on a ${data.streak.current}-day streak`
    );
  }
  if (data.nextUp) {
    const { remaining, title } = data.nextUp;
    parts.push(
      `${remaining} ${remaining === 1 ? 'item' : 'items'} left in ${title}`
    );
  } else if (data.library.coursesCompleted > 0) {
    parts.push(`${data.library.coursesCompleted} courses behind you`);
  }

  if (parts.length === 0) {
    return 'Nothing on the board yet. Open trace and start your first course — your north begins there.';
  }
  return `${parts.join(', and ')}. Keep the trail alive.`;
}

/**
 * nest — the home dashboard. Centre column (greeting, stat tiles, course shelf)
 * plus the profile rail. Every figure comes from `/api/dashboard`.
 */
export function NestDashboard() {
  const { data: session } = useSession();
  const { data } = useDashboard();
  const greeting = useSyncExternalStore(subscribeNoop, getGreeting, getServerGreeting);
  const reduce = useReducedMotion();

  const name = session?.user?.name?.trim() || session?.user?.email?.split('@')[0] || 'there';

  return (
    <div className="flex flex-col gap-3.5 pb-4 xl:flex-row">
      {/* center */}
      <div className="min-w-0 flex-1">
        <motion.div
          initial={reduce ? false : { y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.21, 0.6, 0.35, 1] }}
        >
          <h1
            className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em] sm:text-[34px]"
            style={{ color: 'var(--ink)' }}
          >
            {greeting}, {name}
          </h1>
          <p className="mt-2 max-w-[560px] text-[13px] leading-[1.6] text-[var(--ink-2)]">
            {subheading(data)}
          </p>
        </motion.div>

        <StatTiles data={data} />
        <CourseShelf />
      </div>

      {/* right rail */}
      <ProfileRail data={data} />
    </div>
  );
}
