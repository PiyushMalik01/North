'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import {
  Video,
  FileText,
  File,
  Link as LinkIcon,
  Dumbbell,
  CheckCircle2,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Check,
  ChevronDown,
  Clock,
  Lock,
} from 'lucide-react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore } from '@/store/progressStore';
import { Card, CardLabel } from '@/components/nest/cards/Card';
import { Bar } from '@/components/nest/cards/Bar';
import { container, item } from '@/components/nest/cards/motion';
import { cn } from '@/lib/utils';
import type { MaterialType } from '@/data/platform/content';

function MaterialIcon({ type }: { type: MaterialType }) {
  const props = { size: 15, style: { color: 'var(--text-secondary)' }, strokeWidth: 1.75 };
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

/** Small pill used for the course facts row (hours, cost, certificate, code). */
function Fact({ icon, children }: { icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
      style={{
        background: 'color-mix(in srgb, var(--text-primary) 8%, transparent)',
        color: 'var(--text-secondary)',
      }}
    >
      {icon}
      {children}
    </span>
  );
}

interface CourseDetailProps {
  id: string;
}

export function CourseDetail({ id }: CourseDetailProps) {
  const topics = useContentStore((s) => s.topics);
  const courses = useContentStore((s) => s.courses);
  const modules = useContentStore((s) => s.modules);
  const providers = useContentStore((s) => s.providers);
  const skills = useContentStore((s) => s.skills);
  const materials = useContentStore((s) => s.materials);

  const completedMaterialIds = useProgressStore((s) => s.completedMaterialIds);
  const completedCourseIds = useProgressStore((s) => s.completedCourseIds);
  const toggleMaterial = useProgressStore((s) => s.toggleMaterial);
  const completeCourse = useProgressStore((s) => s.completeCourse);

  const [openModuleId, setOpenModuleId] = useState<string | null>(null);

  const course = courses.find((c) => c.id === id);

  if (!course) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-base" style={{ color: 'var(--text-muted)' }}>
          course not found
        </p>
        <Link
          href="/trace"
          className="text-[13px] font-semibold underline-offset-4 hover:underline"
          style={{ color: 'var(--text-secondary)' }}
        >
          ← trace
        </Link>
      </div>
    );
  }

  const topic = topics.find((t) => t.id === course.topicId);
  const provider = providers.find((p) => p.id === course.providerId);
  const curriculum = modules
    .filter((m) => m.courseId === id)
    .sort((a, b) => a.moduleNumber - b.moduleNumber);
  const courseSkills = (course.skillIds ?? [])
    .map((sid) => skills.find((s) => s.id === sid))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  const prereqs = (course.prereqIds ?? [])
    .map((pid) => courses.find((c) => c.id === pid))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const mats = materials.filter((m) => m.courseId === id);
  const doneMats = mats.filter((m) => completedMaterialIds.includes(m.id)).length;
  const total = mats.length;
  const pct = total > 0 ? Math.round((doneMats / total) * 100) : 0;
  const isDone = completedCourseIds.includes(id);
  const allDone = total > 0 && doneMats === total;

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:py-8"
    >
      {/* back */}
      <motion.div variants={item} className="mb-6">
        <Link
          href="/trace"
          className="inline-flex items-center gap-1.5 text-[13px] transition-opacity hover:opacity-70"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft size={13} />
          trace
        </Link>
      </motion.div>

      {/* header card */}
      <motion.div variants={item} className="mb-5">
        <Card>
          {course.thumbnailUrl && (
            <div
              className="relative mb-4 aspect-[21/9] w-full overflow-hidden rounded-2xl"
              style={{ background: 'color-mix(in srgb, var(--text-primary) 6%, transparent)' }}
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

          <div className="mb-1 flex flex-wrap items-center gap-2">
            {topic && <CardLabel>{topic.name}</CardLabel>}
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{
                background: 'color-mix(in srgb, var(--text-primary) 12%, transparent)',
                color: 'var(--text-secondary)',
              }}
            >
              {course.level}
            </span>
            {course.code && (
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  background: 'color-mix(in srgb, var(--text-primary) 12%, transparent)',
                  color: 'var(--text-secondary)',
                }}
              >
                {course.code}
              </span>
            )}
          </div>

          <h1
            className="mt-2 font-[family-name:var(--font-oswald)] text-3xl font-bold leading-tight sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            {course.title}
          </h1>

          {provider && (
            <a
              href={course.externalUrl ?? provider.websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2.5 inline-flex items-center gap-2 transition-opacity hover:opacity-70"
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
              <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
                {provider.name}
              </span>
              <ArrowUpRight size={13} style={{ color: 'var(--text-muted)' }} />
            </a>
          )}

          <p
            className="mt-3 text-[14px] leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            {course.summary}
          </p>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {course.workloadHours ? (
              <Fact icon={<Clock size={11} />}>{course.workloadHours} hours</Fact>
            ) : null}
            {course.isFree && <Fact>free</Fact>}
            {course.certAvailable && <Fact icon={<Award size={11} />}>certificate</Fact>}
            {curriculum.length > 0 && <Fact>{curriculum.length} modules</Fact>}
          </div>

          {courseSkills.length > 0 && (
            <div className="mt-4">
              <CardLabel className="mb-2">skills</CardLabel>
              <div className="flex flex-wrap gap-1.5">
                {courseSkills.map((s) => (
                  <span
                    key={s.id}
                    className="rounded-full px-2.5 py-1 text-[11px] font-medium"
                    style={{
                      background: 'color-mix(in srgb, var(--text-primary) 8%, transparent)',
                      color: 'var(--text-secondary)',
                    }}
                    title={s.category}
                  >
                    {s.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between text-[12px]">
            <span style={{ color: 'var(--text-muted)' }}>
              {doneMats}/{total} completed
            </span>
            <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              +{course.xp} xp
            </span>
          </div>
          <div className="mt-2">
            <Bar value={pct} height={6} />
          </div>
        </Card>
      </motion.div>

      {/* prerequisites */}
      {prereqs.length > 0 && (
        <motion.div variants={item} className="mb-5">
          <Card>
            <CardLabel className="mb-3">prerequisites</CardLabel>
            <ul className="flex flex-col gap-2">
              {prereqs.map((p) => {
                const met = completedCourseIds.includes(p.id);
                return (
                  <li key={p.id}>
                    <Link
                      href={`/trace/course/${p.id}`}
                      className="flex items-center gap-2.5 text-[13px] transition-opacity hover:opacity-70"
                    >
                      {met ? (
                        <CheckCircle2 size={14} style={{ color: 'var(--text-primary)' }} />
                      ) : (
                        <Lock size={14} style={{ color: 'var(--text-muted)' }} />
                      )}
                      <span style={{ color: met ? 'var(--text-muted)' : 'var(--text-primary)' }}>
                        {p.title}
                      </span>
                      {p.code && (
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {p.code}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Card>
        </motion.div>
      )}

      {/* curriculum */}
      {curriculum.length > 0 && (
        <motion.div variants={item} className="mb-5">
          <Card>
            <CardLabel className="mb-4">curriculum</CardLabel>
            <ul
              className="flex flex-col divide-y"
              style={{ borderColor: 'color-mix(in srgb, var(--text-muted) 15%, transparent)' }}
            >
              {curriculum.map((m) => {
                const open = openModuleId === m.id;
                return (
                  <li key={m.id}>
                    <button
                      onClick={() => setOpenModuleId(open ? null : m.id)}
                      aria-expanded={open}
                      className="flex w-full items-center gap-3 py-3 text-left transition-opacity hover:opacity-80"
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums"
                        style={{
                          background: 'color-mix(in srgb, var(--text-primary) 10%, transparent)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {m.moduleNumber}
                      </span>
                      <span
                        className="flex-1 text-[13px] font-semibold leading-snug"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {m.title}
                      </span>
                      <span
                        className="shrink-0 text-[11px] tabular-nums"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {m.estimatedHours}h
                      </span>
                      <ChevronDown
                        size={14}
                        style={{ color: 'var(--text-muted)' }}
                        className={cn(
                          'shrink-0 transition-transform duration-200',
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
                          <div className="pb-3 pl-9 pr-1">
                            <p
                              className="text-[12px] leading-relaxed"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {m.description}
                            </p>
                            {m.url && (
                              <a
                                href={m.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold transition-opacity hover:opacity-70"
                                style={{ color: 'var(--text-primary)' }}
                              >
                                open module
                                <ArrowUpRight size={12} />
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
          </Card>
        </motion.div>
      )}

      {/* materials list */}
      <motion.div variants={item} className="mb-5">
        <Card>
          <CardLabel className="mb-4">materials</CardLabel>
          {mats.length === 0 ? (
            <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
              No materials yet.
            </p>
          ) : (
            <ul
              className="flex flex-col divide-y"
              style={{ borderColor: 'color-mix(in srgb, var(--text-muted) 15%, transparent)' }}
            >
              {mats.map((m) => {
                const done = completedMaterialIds.includes(m.id);
                const external = m.url !== '#';
                return (
                  <li key={m.id} className="flex items-center gap-3 py-3">
                    {/* checkbox */}
                    <button
                      onClick={() => toggleMaterial(m.id)}
                      aria-label={done ? `Mark ${m.title} as not done` : `Mark ${m.title} as done`}
                      aria-pressed={done}
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-opacity hover:opacity-80"
                      style={{
                        borderColor: done
                          ? 'var(--text-primary)'
                          : 'color-mix(in srgb, var(--text-muted) 50%, transparent)',
                        background: done ? 'var(--text-primary)' : 'transparent',
                      }}
                    >
                      {done && (
                        <Check size={11} style={{ color: 'var(--scene-bg)' }} strokeWidth={3} />
                      )}
                    </button>

                    {/* type icon */}
                    <MaterialIcon type={m.type} />

                    {/* title - opens the real source */}
                    {external ? (
                      <a
                        href={m.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-1 items-center gap-1.5 text-[13px] leading-snug transition-opacity hover:opacity-70"
                        style={{
                          color: done ? 'var(--text-muted)' : 'var(--text-primary)',
                          textDecoration: done ? 'line-through' : 'none',
                        }}
                      >
                        {m.title}
                        <ArrowUpRight size={12} style={{ color: 'var(--text-muted)' }} />
                      </a>
                    ) : (
                      <span
                        className="flex-1 text-[13px] leading-snug"
                        style={{
                          color: done ? 'var(--text-muted)' : 'var(--text-primary)',
                          textDecoration: done ? 'line-through' : 'none',
                        }}
                      >
                        {m.title}
                      </span>
                    )}

                    {/* duration */}
                    <span
                      className="shrink-0 text-[11px] tabular-nums"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {m.minutes}m
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </motion.div>

      {/* complete / prove actions */}
      <motion.div variants={item} className="flex flex-wrap items-center gap-3">
        {isDone ? (
          <div
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold"
            style={{
              background: 'color-mix(in srgb, var(--text-primary) 10%, transparent)',
              color: 'var(--text-muted)',
            }}
          >
            <CheckCircle2 size={15} />
            completed
          </div>
        ) : allDone ? (
          <button
            onClick={() => completeCourse(id, course.xp)}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold transition-opacity hover:opacity-85"
            style={{ background: 'var(--text-primary)', color: 'var(--scene-bg)' }}
          >
            complete course +{course.xp} xp
          </button>
        ) : null}

        {course.externalUrl && (
          <a
            href={course.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-[13px] font-semibold transition-opacity hover:opacity-85"
            style={{
              background: 'color-mix(in srgb, var(--text-primary) 10%, transparent)',
              color: 'var(--text-primary)',
            }}
          >
            start course
            <ArrowUpRight size={14} />
          </a>
        )}

        {course.proveId && (
          <Link
            href={`/prove?a=${course.proveId}`}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold transition-opacity hover:opacity-70"
            style={{ color: 'var(--text-secondary)' }}
          >
            test yourself →
          </Link>
        )}
      </motion.div>
    </motion.div>
  );
}
