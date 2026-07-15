'use client';

import { useSyncExternalStore } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useOnboardingStore } from '@/store/onboardingStore';
import { mockPlayer } from '@/data/gameData';
import { StatTiles } from './StatTiles';
import { CourseShelf } from './CourseShelf';
import { ProfileRail } from './ProfileRail';

const subscribeName = (cb: () => void) => useOnboardingStore.subscribe(cb);
const getName = () => useOnboardingStore.getState().data.name?.trim() || mockPlayer.name;
const getServerName = () => mockPlayer.name;

const subscribeNoop = () => () => {};
const getGreeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
};
const getServerGreeting = () => 'Welcome back';

/**
 * nest - the home dashboard. Center column (greeting, stat tiles, course shelf)
 * plus the education-style profile rail, laid out on the reference's padded
 * canvas. All data is live from the player's stores where wired.
 */
export function NestDashboard() {
  const name = useSyncExternalStore(subscribeName, getName, getServerName);
  const greeting = useSyncExternalStore(subscribeNoop, getGreeting, getServerGreeting);
  const reduce = useReducedMotion();

  return (
    <div className="flex flex-col gap-3.5 pb-4 xl:flex-row">
      {/* center */}
      <div className="min-w-0 flex-1">
        <motion.div
          initial={reduce ? false : { y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, ease: [0.21, 0.6, 0.35, 1] }}
        >
          <h1 className="text-[30px] font-extrabold leading-[1.1] tracking-[-0.02em] sm:text-[34px]" style={{ color: 'var(--ink)' }}>
            {greeting}, {name}
          </h1>
          <p className="mt-2 max-w-[560px] text-[13px] leading-[1.6] text-[var(--ink-2)]">
            You are on a 7-day streak and about 40 minutes from your next unlock. Keep the trail
            alive - your north is closer than yesterday.
          </p>
        </motion.div>

        <StatTiles />
        <CourseShelf />
      </div>

      {/* right rail */}
      <ProfileRail />
    </div>
  );
}
