'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Dumbbell,
  File,
  FileText,
  Link as LinkIcon,
  Video,
} from 'lucide-react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore } from '@/store/progressStore';
import { Page } from '@/components/app/ui/Page';
import { Meter } from '@/components/app/ui/Meter';
import { Chip } from '@/components/app/ui/Chip';
import { Explain } from '@/components/app/ui/Explain';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { INK, PASTEL, inkAlpha } from '@/components/app/ui/palette';
import { formatMinutes } from '@/lib/dashboard/metrics';
import { cn } from '@/lib/utils';
import type { MaterialType } from '@/data/platform/content';

const TYPE_LABEL: Record<MaterialType, string> = {
  video: 'Video',
  article: 'Article',
  doc: 'Reference',
  link: 'Link',
  exercise: 'Exercise',
};

function MaterialIcon({ type }: { type: MaterialType }) {
  const props = { size: 15, strokeWidth: 1.9 };
  switch (type) {
    case 'video':
      return <Video {...props} />;
    case 'article':
      return <FileText {...props} />;
    case 'doc':
      return <File {...props} />;
    case 'link':
      return <LinkIcon {...props} />;
    case 'exercise':
      return <Dumbbell {...props} />;
  }
}

/**
 * One course: what it covers, its lessons, and the assessment that closes it.
 *
 * Ticking a lesson now records how long that lesson runs, which is where the
 * "time studied" figures on the dashboard come from. Before this, the call
 * passed neither XP nor minutes, so a finished lesson left no trace anywhere.
 */
export function CourseDetail({ id }: { id: string }) {
  const topics = useContentStore((s) => s.topics);
  const courses = useContentStore((s) => s.courses);
  const materials = useContentStore((s) => s.materials);

  const completedMaterialIds = useProgressStore((s) => s.completedMaterialIds);
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds);
  const toggleMaterial = useProgressStore((s) => s.toggleMaterial);
  const completeCourse = useProgressStore((s) => s.completeCourse);

  const course = courses.find((c) => c.id === id);

  if (!course) {
    return (
      <Page>
        <EmptyState
          icon={FileText}
          hue="blue"
          title="That course is not here"
          body="It may have been unpublished, or the link may be out of date. The library has everything that is currently available."
          action={{ label: 'Open the library', href: '/trace/courses' }}
        />
      </Page>
    );
  }

  const topic = topics.find((t) => t.id === course.topicId);
  const mats = materials.filter((m) => m.courseId === id);
  const doneMats = mats.filter((m) => completedMaterialIds.includes(m.id)).length;
  const total = mats.length;
  const pct = total > 0 ? Math.round((doneMats / total) * 100) : 0;
  const isDone = completedCourseIds.includes(id);
  const allDone = total === 0 || doneMats === total;
  const totalMinutes = mats.reduce((sum, m) => sum + m.minutes, 0);
  const leftMinutes = mats
    .filter((m) => !completedMaterialIds.includes(m.id))
    .reduce((sum, m) => sum + m.minutes, 0);

  return (
    <Page>
      <Link
        href="/trace/courses"
        className="mb-4 flex w-fit items-center gap-1.5 text-[12.5px] font-bold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
      >
        <ArrowLeft size={14} strokeWidth={2.4} />
        The library
      </Link>

      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.21, 0.6, 0.35, 1] }}
        className="rounded-[24px] p-5"
        style={{ background: PASTEL.blue.fill, color: INK }}
      >
        <div className="flex flex-wrap items-center gap-2">
          {topic && (
            <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold">
              {topic.name}
            </span>
          )}
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-bold capitalize"
            style={{ background: 'rgba(255,255,255,0.65)' }}
          >
            {course.level}
          </span>
        </div>

        <h1 className="mt-3 text-[26px] font-extrabold leading-[1.15] tracking-[-0.02em] sm:text-[30px]">
          {course.title}
        </h1>
        <p className="mt-2 max-w-[62ch] text-[13.5px] leading-[1.55]" style={{ color: inkAlpha(0.68) }}>
          {course.summary}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] font-bold">
          <span>{total} lesson{total === 1 ? '' : 's'}</span>
          <span>{formatMinutes(totalMinutes)} of material</span>
          <span className="flex items-center gap-1">
            +{course.xp} xp on completion
            <Explain
              on="ink"
              text="Lessons record your time and keep your streak alive. The XP lands when you mark the whole course complete."
            />
          </span>
        </div>

        <div className="mt-4">
          <Meter
            value={isDone ? 100 : pct}
            on="ink"
            caption={
              isDone
                ? 'Course complete'
                : `${doneMats} of ${total} done · ${formatMinutes(leftMinutes)} left`
            }
          />
        </div>
      </motion.header>

      <section className="mt-4 rounded-[24px] p-5" style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}>
        <h2 className="text-[15px] font-bold text-[var(--ink)]">Lessons</h2>
        <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
          Tick each one as you finish it. That is what North counts.
        </p>

        {mats.length === 0 ? (
          <p className="mt-4 text-[13px] text-[var(--ink-2)]">
            No lessons have been added to this course yet. You can still mark it complete if you
            have covered the material elsewhere.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col">
            {mats.map((m, i) => {
              const done = completedMaterialIds.includes(m.id);
              return (
                <li key={m.id} style={i > 0 ? { borderTop: '1px solid var(--line)' } : undefined}>
                  <button
                    type="button"
                    onClick={() => toggleMaterial(m.id, 0, m.minutes, m.title)}
                    aria-pressed={done}
                    className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3 text-left transition-colors hover:bg-[var(--panel-2)]"
                  >
                    <span
                      className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-[7px]"
                      style={{
                        background: done ? 'var(--active)' : 'var(--panel-2)',
                        border: done ? 'none' : '1.5px solid var(--line-2)',
                        color: 'var(--active-fg)',
                      }}
                    >
                      {done && <Check size={12} strokeWidth={3.2} />}
                    </span>

                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]"
                      style={{ background: PASTEL.purple.wash, color: INK }}
                      title={TYPE_LABEL[m.type]}
                    >
                      <MaterialIcon type={m.type} />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className={cn('block text-[13.5px] font-semibold leading-snug', done && 'line-through')}
                        style={{ color: done ? 'var(--ink-3)' : 'var(--ink)' }}
                      >
                        {m.title}
                      </span>
                      <span className="block text-[11.5px] font-semibold text-[var(--ink-3)]">
                        {TYPE_LABEL[m.type]}
                      </span>
                    </span>

                    <span className="shrink-0 text-[11.5px] font-bold tabular-nums text-[var(--ink-2)]">
                      {m.minutes}m
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-4 flex flex-wrap items-center gap-3">
        {isDone ? (
          <span
            className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold"
            style={{ background: PASTEL.mint.fill, color: INK }}
          >
            <CheckCircle2 size={16} strokeWidth={2.2} />
            Course complete · {course.xp} xp earned
          </span>
        ) : (
          <button
            type="button"
            disabled={!allDone}
            onClick={() => completeCourse(id, course.xp, course.title)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold transition-transform',
              allDone ? 'hover:scale-105' : 'cursor-not-allowed',
            )}
            style={
              allDone
                ? { background: 'var(--active)', color: 'var(--active-fg)' }
                : { background: 'var(--panel-2)', color: 'var(--ink-3)' }
            }
          >
            {allDone
              ? `Mark complete · +${course.xp} xp`
              : `${total - doneMats} lesson${total - doneMats === 1 ? '' : 's'} left before you can finish`}
          </button>
        )}

        {course.proveId && (
          <Link
            href={`/prove?a=${course.proveId}`}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-[13px] font-bold transition-colors"
            style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
          >
            Take the assessment
            <ArrowRight size={14} strokeWidth={2.4} />
          </Link>
        )}
      </section>

      {course.tags && course.tags.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--ink-3)]">
            Skills this evidences
          </span>
          {course.tags.map((tag) => (
            <Chip key={tag}>{tag}</Chip>
          ))}
        </div>
      )}
    </Page>
  );
}
