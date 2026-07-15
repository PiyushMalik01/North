'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { useSyncExternalStore } from 'react';
import { Bell, Settings, UserRound, ChevronRight, Code2, Briefcase, Star } from 'lucide-react';
import { useOnboardingStore } from '@/store/onboardingStore';
import { mockPlayer } from '@/data/gameData';
import { INK, PASTEL } from './palette';
import { ActivityCard } from './ActivityCard';

const subscribeName = (cb: () => void) => useOnboardingStore.subscribe(cb);
const getName = () => useOnboardingStore.getState().data.name?.trim() || mockPlayer.name;
const getServerName = () => mockPlayer.name;

/**
 * The right rail, cloned from the education dashboard: a profile header, a flock
 * pill, the activity card, and "your courses" gradient cards. Recolored to
 * North's pop pastels and wired to the player's identity + progress.
 */
export function ProfileRail() {
  const name = useSyncExternalStore(subscribeName, getName, getServerName);
  const reduce = useReducedMotion();
  const initial = (name[0] ?? '?').toUpperCase();

  return (
    <motion.aside
      className="flex w-full shrink-0 flex-col rounded-[24px] px-5 pb-5 pt-5 lg:w-[340px]"
      style={{ background: 'var(--panel-2)' }}
      initial={reduce ? false : { x: 24, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.1, ease: [0.21, 0.6, 0.35, 1] }}
    >
      {/* header row */}
      <div className="flex items-center justify-between">
        <Link href="/ping" aria-label="Notifications" className="text-[var(--ink)] transition-transform hover:scale-110">
          <Bell size={19} strokeWidth={1.8} />
        </Link>
        <Link href="/settings" aria-label="Settings" className="text-[var(--ink)] transition-transform hover:rotate-45">
          <Settings size={19} strokeWidth={1.8} />
        </Link>
      </div>

      {/* profile */}
      <div
        className="mx-auto mt-2 flex h-[76px] w-[76px] items-center justify-center rounded-full text-[26px] font-bold"
        style={{ background: PASTEL.purple.fill, color: INK }}
      >
        {initial}
      </div>
      <p className="mt-3 text-center text-[19px] font-bold" style={{ color: 'var(--ink)' }}>
        {name}
      </p>

      {/* flock pill */}
      <Link
        href="/huddle/flock"
        className="mt-4 flex h-12 items-center rounded-full px-2 transition-transform hover:scale-[1.01]"
        style={{ background: 'var(--panel)' }}
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ border: `1.5px solid ${PASTEL.purple.fill}` }}>
          <UserRound size={16} strokeWidth={1.8} style={{ color: INK }} />
        </span>
        <span className="ml-3 text-[14px] font-bold" style={{ color: 'var(--ink)' }}>274</span>
        <span className="ml-1.5 text-[13px] font-medium text-[var(--ink-2)]">in your flock</span>
        <span className="ml-auto flex">
          {['A', 'R', 'M'].map((c, i) => (
            <span
              key={c}
              className="flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 border-white text-[9px] font-bold"
              style={{ background: PASTEL.blue.fill, color: INK, marginLeft: i === 0 ? 0 : -9, zIndex: i }}
            >
              {c}
            </span>
          ))}
        </span>
        <ChevronRight size={15} strokeWidth={2} className="ml-2 mr-1.5 text-[var(--ink-2)]" />
      </Link>

      {/* activity */}
      <div className="mt-3.5">
        <ActivityCard />
      </div>

      {/* your courses */}
      <p className="mt-5 text-[14px] font-bold" style={{ color: 'var(--ink)' }}>Your courses</p>

      <RailCourse
        href="/trace"
        icon={Code2}
        category="Web Dev"
        title="Next.js App Router, End to End"
        learners="9,530"
        rating={4.8}
        fill="salmon"
      />
      <RailCourse
        href="/trace"
        icon={Briefcase}
        category="Career"
        title="Land Your First Frontend Internship"
        learners="1,463"
        rating={4.9}
        fill="peach"
      />
    </motion.aside>
  );
}

function RailCourse({
  href,
  icon: Icon,
  category,
  title,
  learners,
  rating,
  fill,
}: {
  href: string;
  icon: typeof Code2;
  category: string;
  title: string;
  learners: string;
  rating: number;
  fill: keyof typeof PASTEL;
}) {
  const pal = PASTEL[fill];
  return (
    <Link href={href} className="mt-3 block">
      <motion.div
        whileHover={{ y: -3 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="relative flex h-[176px] flex-col rounded-[24px] p-[18px]"
        style={{ background: pal.fill, color: INK }}
      >
        <div className="flex items-start">
          <span className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-white">
            <Icon size={18} strokeWidth={1.9} style={{ color: INK }} />
          </span>
          <span className="ml-3 mt-3 text-[12.5px] font-semibold">{category}</span>
          <span className="ml-auto flex h-[30px] items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-bold">
            <Star size={11} fill="#F2A93B" strokeWidth={0} />
            {rating.toFixed(1)}
          </span>
        </div>
        <p className="mt-auto text-[18px] font-bold leading-[1.25]">{title}</p>
        <p className="mt-1.5 text-[12px] font-medium" style={{ color: `${INK}99` }}>{learners} learners</p>
      </motion.div>
    </Link>
  );
}
