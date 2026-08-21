'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { useSession } from 'next-auth/react';
import { Bell, Settings, UserRound, ChevronRight, BookOpen } from 'lucide-react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore } from '@/store/progressStore';
import { INK, PASTEL } from './palette';
import { ActivityCard } from './ActivityCard';
import type { DashboardResponse } from '@/lib/dashboard/useDashboard';

const FILLS: (keyof typeof PASTEL)[] = ['salmon', 'peach', 'blue'];

/**
 * The right rail: profile header, flock pill, activity, and the courses this
 * person actually has open.
 *
 * It previously showed a mock player's name, a literal "274 in your flock" with
 * three decorative initials, and two invented courses with fabricated learner
 * counts ("9,530 learners · 4.8★") that matched no row in the catalogue.
 */
export function ProfileRail({ data }: { data: DashboardResponse | null }) {
  const { data: session } = useSession();
  const reduce = useReducedMotion();

  const courses = useContentStore((s) => s.courses);
  const materials = useContentStore((s) => s.materials);
  const completedMaterialIds = useProgressStore((s) => s.completedMaterialIds);
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds);

  const name = session?.user?.name?.trim() || session?.user?.email?.split('@')[0] || 'you';
  const initial = (name[0] ?? '?').toUpperCase();

  const done = new Set(completedMaterialIds);
  const open = courses
    .filter((c) => !completedCourseIds.includes(c.id))
    .map((c) => {
      const mats = materials.filter((m) => m.courseId === c.id);
      const doneCount = mats.filter((m) => done.has(m.id)).length;
      return { course: c, total: mats.length, done: doneCount };
    })
    .filter((c) => c.total > 0 && c.done > 0)
    .sort((a, b) => b.done / b.total - a.done / a.total)
    .slice(0, 2);

  const peers = data?.flock.peers ?? 0;
  const initials = data?.flock.peerInitials ?? [];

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
        <Link
          href="/ping"
          aria-label={
            data?.flock.unreadThreads
              ? `Notifications, ${data.flock.unreadThreads} unread`
              : 'Notifications'
          }
          className="relative text-[var(--ink)] transition-transform hover:scale-110"
        >
          <Bell size={19} strokeWidth={1.8} />
          {!!data?.flock.unreadThreads && (
            <span
              className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full"
              style={{ background: '#E5484D' }}
            />
          )}
        </Link>
        <Link
          href="/settings"
          aria-label="Settings"
          className="text-[var(--ink)] transition-transform hover:rotate-45"
        >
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
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full"
          style={{ border: `1.5px solid ${PASTEL.purple.fill}` }}
        >
          <UserRound size={16} strokeWidth={1.8} style={{ color: INK }} />
        </span>
        <span className="ml-3 text-[14px] font-bold tabular-nums" style={{ color: 'var(--ink)' }}>
          {peers}
        </span>
        <span className="ml-1.5 text-[13px] font-medium text-[var(--ink-2)]">
          {peers === 1 ? 'in your flock' : 'in your flock'}
        </span>
        <span className="ml-auto flex">
          {initials.map((c, i) => (
            <span
              key={`${c}-${i}`}
              className="flex h-[26px] w-[26px] items-center justify-center rounded-full border-2 border-white text-[9px] font-bold"
              style={{
                background: PASTEL.blue.fill,
                color: INK,
                marginLeft: i === 0 ? 0 : -9,
                zIndex: i,
              }}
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

      {/* courses this person has open */}
      <p className="mt-5 text-[14px] font-bold" style={{ color: 'var(--ink)' }}>
        Your courses
      </p>

      {open.length === 0 ? (
        <Link
          href="/trace"
          className="mt-3 flex flex-col rounded-[24px] p-[18px] transition-transform hover:-translate-y-0.5"
          style={{ background: PASTEL.salmon.fill, color: INK }}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-white">
            <BookOpen size={18} strokeWidth={1.9} style={{ color: INK }} />
          </span>
          <p className="mt-4 text-[18px] font-bold leading-[1.25]">Nothing open yet</p>
          <p className="mt-1.5 text-[12px] font-medium" style={{ color: `${INK}99` }}>
            Pick a course in trace to get going
          </p>
        </Link>
      ) : (
        open.map((entry, i) => (
          <RailCourse
            key={entry.course.id}
            href={`/trace/course/${entry.course.id}`}
            title={entry.course.title}
            level={entry.course.level}
            done={entry.done}
            total={entry.total}
            fill={FILLS[i % FILLS.length]}
          />
        ))
      )}
    </motion.aside>
  );
}

function RailCourse({
  href,
  title,
  level,
  done,
  total,
  fill,
}: {
  href: string;
  title: string;
  level: string;
  done: number;
  total: number;
  fill: keyof typeof PASTEL;
}) {
  const pal = PASTEL[fill];
  const pct = Math.round((done / total) * 100);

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
            <BookOpen size={18} strokeWidth={1.9} style={{ color: INK }} />
          </span>
          <span className="ml-3 mt-3 text-[12.5px] font-semibold capitalize">{level}</span>
          <span className="ml-auto flex h-[30px] items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-bold tabular-nums">
            {pct}%
          </span>
        </div>
        <p className="mt-auto text-[18px] font-bold leading-[1.25]">{title}</p>
        <p className="mt-1.5 text-[12px] font-medium" style={{ color: `${INK}99` }}>
          {done} of {total} done
        </p>
      </motion.div>
    </Link>
  );
}
