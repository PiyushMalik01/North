'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { GraduationCap, BookOpen, Check, Clock } from 'lucide-react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore } from '@/store/progressStore';
import { INK, PASTEL, type PastelKey } from './palette';

/**
 * The course grid — real courses from the catalogue, filtered by real topic.
 *
 * This used to be six invented tracks with fabricated learner counts
 * ("9,530 learners"), star ratings, and "Top 10" badges, none of which
 * corresponded to a row in the database, all linking to `/trace` regardless of
 * which card was clicked. Nothing here is a number the platform does not have.
 */

const FILLS: PastelKey[] = ['salmon', 'gold', 'purple', 'mint', 'peach', 'blue'];

interface ShelfCourse {
  id: string;
  title: string;
  topicName: string;
  level: string;
  minutes: number;
  total: number;
  done: number;
  completed: boolean;
}

export function CourseShelf() {
  const [topicId, setTopicId] = useState('all');
  const reduce = useReducedMotion();

  const topics = useContentStore((s) => s.topics);
  const courses = useContentStore((s) => s.courses);
  const materials = useContentStore((s) => s.materials);
  const hydrated = useContentStore((s) => s.hydrated);
  const completedMaterialIds = useProgressStore((s) => s.completedMaterialIds);
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds);

  const shelf = useMemo<ShelfCourse[]>(() => {
    const done = new Set(completedMaterialIds);
    const finished = new Set(completedCourseIds);
    const topicName = new Map(topics.map((t) => [t.id, t.name]));

    return courses.map((c) => {
      const mats = materials.filter((m) => m.courseId === c.id);
      return {
        id: c.id,
        title: c.title,
        topicName: topicName.get(c.topicId) ?? 'Course',
        level: c.level,
        minutes: mats.reduce((sum, m) => sum + m.minutes, 0),
        total: mats.length,
        done: mats.filter((m) => done.has(m.id)).length,
        completed: finished.has(c.id),
      };
    });
  }, [courses, materials, topics, completedMaterialIds, completedCourseIds]);

  const visible = useMemo(() => {
    const filtered =
      topicId === 'all'
        ? shelf
        : shelf.filter((c) => topics.find((t) => t.id === topicId)?.name === c.topicName);
    // Started but unfinished first — that is what "keep climbing" means.
    return [...filtered]
      .sort((a, b) => {
        const aStarted = a.done > 0 && !a.completed ? 0 : a.completed ? 2 : 1;
        const bStarted = b.done > 0 && !b.completed ? 0 : b.completed ? 2 : 1;
        return aStarted - bStarted;
      })
      .slice(0, 6);
  }, [shelf, topicId, topics]);

  return (
    <section className="mt-7">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-[17px] font-bold" style={{ color: 'var(--ink)' }}>
          Keep climbing
        </h2>
        <Link
          href="/trace"
          className="text-[12.5px] font-semibold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
        >
          See all
        </Link>
      </div>

      {/* topic pills, from the catalogue */}
      <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1">
        {[{ id: 'all', name: 'All' }, ...topics].map((t) => {
          const active = topicId === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTopicId(t.id)}
              aria-pressed={active}
              className="relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-colors"
              style={{ color: active ? 'var(--active-fg)' : 'var(--ink)' }}
            >
              {active && (
                <motion.span
                  layoutId="cat-pill"
                  className="absolute inset-0 -z-0 rounded-full"
                  style={{ background: 'var(--active)' }}
                  transition={{ type: 'spring', stiffness: 480, damping: 40 }}
                />
              )}
              {!active && (
                <span
                  className="absolute inset-0 -z-0 rounded-full"
                  style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
                />
              )}
              {t.id === 'all' && <GraduationCap size={15} strokeWidth={2} className="relative z-[1]" />}
              <span className="relative z-[1]">{t.name}</span>
            </button>
          );
        })}
      </div>

      {!hydrated && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[172px] animate-pulse rounded-[24px] bg-[var(--panel)]" />
          ))}
        </div>
      )}

      {hydrated && visible.length === 0 && (
        <p className="rounded-[24px] p-6 text-center text-[13px] text-[var(--ink-2)]" style={{ background: 'var(--panel)' }}>
          No courses in the library yet.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <AnimatePresence mode="popLayout">
          {visible.map((course, i) => (
            <motion.div
              key={course.id}
              layout
              initial={reduce ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.21, 0.6, 0.35, 1] }}
            >
              <CourseCard course={course} fill={FILLS[i % FILLS.length]} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}

function CourseCard({ course, fill }: { course: ShelfCourse; fill: PastelKey }) {
  const pal = PASTEL[fill];
  const pct = course.total > 0 ? Math.round((course.done / course.total) * 100) : 0;

  return (
    <Link href={`/trace/course/${course.id}`} className="block">
      <motion.div
        whileHover={{ y: -4 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="relative flex h-[172px] flex-col overflow-hidden rounded-[24px] p-[18px]"
        style={{ background: pal.fill, color: INK }}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-[15px] bg-white">
            <BookOpen size={18} strokeWidth={1.9} style={{ color: INK }} />
          </span>
          <span className="mt-3 text-[12.5px] font-semibold">{course.topicName}</span>
          <div className="ml-auto flex items-center gap-1.5">
            {course.completed ? (
              <span className="flex h-[30px] items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-bold">
                <Check size={11} strokeWidth={3} />
                Done
              </span>
            ) : (
              <span className="flex h-[30px] items-center gap-1 rounded-full bg-white px-2.5 text-[12px] font-bold tabular-nums">
                <Clock size={11} strokeWidth={2.4} />
                {course.minutes}m
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-auto text-[18px] font-bold leading-[1.25]">{course.title}</h3>
        <p className="mt-1.5 text-[12px] font-medium capitalize" style={{ color: `${INK}99` }}>
          {course.level} · {course.done}/{course.total} done
        </p>

        {/* progress bar, in place of the old decorative learner chips */}
        <span
          className="absolute bottom-0 left-0 h-1.5 rounded-full transition-[width] duration-500"
          style={{ background: pal.deco, width: `${pct}%` }}
          aria-hidden
        />
      </motion.div>
    </Link>
  );
}
