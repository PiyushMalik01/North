'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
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
import { youtubeVideoId } from '@/lib/media/youtube';
import VideoEmbed from '@/components/trace/VideoEmbed';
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

/** One catalog fact, e.g. "12 hours" or "certificate". */
function Fact({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      {icon}
      {children}
    </span>
  );
}

/**
 * One course: what it covers, its lessons, and the assessment that closes it.
 *
 * Ticking a lesson now records how long that lesson runs, which is where the
 * "time studied" figures on the dashboard come from. Before this, the call
 * passed neither XP nor minutes, so a finished lesson left no trace anywhere.
 *
 * Externally sourced courses carry catalog metadata (provider, thumbnail,
 * workload, official curriculum). All of it is optional, so courses authored in
 * the admin CMS simply render without those blocks.
 */
export function CourseDetail({ id }: { id: string }) {
  const topics = useContentStore((s) => s.topics);
  const courses = useContentStore((s) => s.courses);
  const materials = useContentStore((s) => s.materials);
  const modules = useContentStore((s) => s.modules);
  const providers = useContentStore((s) => s.providers);

  const completedMaterialIds = useProgressStore((s) => s.completedMaterialIds);
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds);
  const toggleMaterial = useProgressStore((s) => s.toggleMaterial);
  const completeCourse = useProgressStore((s) => s.completeCourse);

  const [openModuleId, setOpenModuleId] = useState<string | null>(null);
  // Only one player open at a time: several autoplaying iframes on one page is
  // both a bandwidth problem and a bad demo.
  const [openVideo, setOpenVideo] = useState<string | null>(null);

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
  const provider = providers.find((p) => p.id === course.providerId);
  const curriculum = modules
    .filter((m) => m.courseId === id)
    .sort((a, b) => a.moduleNumber - b.moduleNumber);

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
        {course.thumbnailUrl && (
          <div
            className="relative mb-4 aspect-[21/9] w-full overflow-hidden rounded-[16px]"
            style={{ background: inkAlpha(0.06) }}
          >
            <Image
              src={course.thumbnailUrl}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              priority
              className="object-cover"
            />
          </div>
        )}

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
          {course.code && (
            <span
              className="rounded-full px-2.5 py-1 text-[11px] font-bold"
              style={{ background: 'rgba(255,255,255,0.65)' }}
            >
              {course.code}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-[26px] font-extrabold leading-[1.15] tracking-[-0.02em] sm:text-[30px]">
          {course.title}
        </h1>

        {provider && (
          <a
            href={course.externalUrl ?? provider.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-2 transition-opacity hover:opacity-70"
          >
            {provider.logoUrl && (
              <Image
                src={provider.logoUrl}
                alt=""
                width={20}
                height={20}
                unoptimized
                className="rounded-[5px]"
              />
            )}
            <span className="text-[12.5px] font-bold">{provider.name}</span>
            <ArrowUpRight size={13} style={{ color: inkAlpha(0.55) }} />
          </a>
        )}

        <p
          className="mt-2 max-w-[62ch] text-[13.5px] leading-[1.55]"
          style={{ color: inkAlpha(0.68) }}
        >
          {course.summary}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] font-bold">
          <span>
            {total} lesson{total === 1 ? '' : 's'}
          </span>
          <span>{formatMinutes(totalMinutes)} of material</span>
          {course.workloadHours ? (
            <Fact icon={<Clock size={12} strokeWidth={2.4} />}>
              {course.workloadHours} hours total
            </Fact>
          ) : null}
          {curriculum.length > 0 && <Fact>{curriculum.length} modules</Fact>}
          {course.isFree && <Fact>free</Fact>}
          {course.certAvailable && (
            <Fact icon={<Award size={12} strokeWidth={2.4} />}>certificate</Fact>
          )}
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

      <section
        className="mt-4 rounded-[24px] p-5"
        style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
      >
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
              const videoId = youtubeVideoId(m.url);
              const isOpen = openVideo === m.id;
              return (
                <li key={m.id} style={i > 0 ? { borderTop: '1px solid var(--line)' } : undefined}>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void toggleMaterial(m.id)}
                      aria-pressed={done}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-[12px] px-2 py-3 text-left transition-colors hover:bg-[var(--panel-2)]"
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
                          className={cn(
                            'block text-[13.5px] font-semibold leading-snug',
                            done && 'line-through'
                          )}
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

                    {videoId ? (
                      <button
                        type="button"
                        onClick={() => setOpenVideo(isOpen ? null : m.id)}
                        aria-expanded={isOpen}
                        aria-label={isOpen ? `Hide "${m.title}"` : `Watch "${m.title}"`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] transition-colors hover:bg-[var(--panel-2)]"
                        style={{ color: 'var(--ink-2)' }}
                      >
                        <ChevronDown
                          size={16}
                          strokeWidth={2.4}
                          style={{
                            transform: isOpen ? 'rotate(180deg)' : 'none',
                            transition: 'transform 160ms ease',
                          }}
                        />
                      </button>
                    ) : (
                      m.url && (
                        <a
                          href={m.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open "${m.title}" in a new tab`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] transition-colors hover:bg-[var(--panel-2)]"
                          style={{ color: 'var(--ink-2)' }}
                        >
                          <ArrowUpRight size={16} strokeWidth={2.4} />
                        </a>
                      )
                    )}
                  </div>

                  {videoId && (
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: 'easeOut' }}
                          className="overflow-hidden"
                        >
                          <div className="px-2 pb-3">
                            <VideoEmbed videoId={videoId} title={m.title} />
                            <a
                              href={m.url ?? undefined}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold transition-opacity hover:opacity-70"
                              style={{ color: 'var(--ink-2)' }}
                            >
                              Watch on YouTube
                              <ArrowUpRight size={12} strokeWidth={2.4} />
                            </a>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  )}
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
            onClick={() => void completeCourse(id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold transition-transform',
              allDone ? 'hover:scale-105' : 'cursor-not-allowed'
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

      {curriculum.length > 0 && (
        <section
          className="mt-4 rounded-[24px] p-5"
          style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
        >
          <h2 className="text-[15px] font-bold text-[var(--ink)]">Curriculum</h2>
          <p className="mt-0.5 text-[12.5px] text-[var(--ink-2)]">
            The official outline published by {provider ? provider.name : 'the provider'}. North
            does not track these; the lessons above are what count.
          </p>

          <ul className="mt-4 flex flex-col">
            {curriculum.map((m, i) => {
              const open = openModuleId === m.id;
              return (
                <li key={m.id} style={i > 0 ? { borderTop: '1px solid var(--line)' } : undefined}>
                  <button
                    type="button"
                    onClick={() => setOpenModuleId(open ? null : m.id)}
                    aria-expanded={open}
                    className="flex w-full items-center gap-3 rounded-[12px] px-2 py-3 text-left transition-colors hover:bg-[var(--panel-2)]"
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tabular-nums"
                      style={{ background: 'var(--panel-2)', color: 'var(--ink-2)' }}
                    >
                      {m.moduleNumber}
                    </span>
                    <span className="min-w-0 flex-1 text-[13.5px] font-semibold leading-snug text-[var(--ink)]">
                      {m.title}
                    </span>
                    <span className="shrink-0 text-[11.5px] font-bold tabular-nums text-[var(--ink-2)]">
                      {m.estimatedHours}h
                    </span>
                    <ChevronDown
                      size={14}
                      strokeWidth={2.4}
                      className={cn(
                        'shrink-0 text-[var(--ink-3)] transition-transform duration-200',
                        open && 'rotate-180'
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pb-3 pl-11 pr-2">
                          <p className="text-[12.5px] leading-[1.55] text-[var(--ink-2)]">
                            {m.description}
                          </p>
                          {m.url && (
                            <a
                              href={m.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex items-center gap-1 text-[12px] font-bold text-[var(--ink)] transition-opacity hover:opacity-70"
                            >
                              Open this module
                              <ArrowUpRight size={12} strokeWidth={2.4} />
                            </a>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        </section>
      )}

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

      {course.externalUrl && (
        <a
          href={course.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-[13px] font-bold transition-colors"
          style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
        >
          Open the course on {provider ? provider.name : 'the provider site'}
          <ArrowUpRight size={14} strokeWidth={2.4} />
        </a>
      )}
    </Page>
  );
}
