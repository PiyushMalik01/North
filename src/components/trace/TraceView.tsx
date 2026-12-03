'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { CheckCircle2, Circle, Lock, Map, RefreshCw, Route } from 'lucide-react';
import { useContentStore } from '@/store/contentStore';
import { useSnapshot, formatMinutes } from '@/lib/dashboard/metrics';
import { Page, Section } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { ZoneTabs } from '@/components/app/ZoneSubnav';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { Meter } from '@/components/app/ui/Meter';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { CourseTile, topicHue } from './CourseTile';
import { SkillMap } from './SkillMap';
import { TraceRail } from './TraceRail';
import { PlanPanel } from './PlanPanel';
import { RecommendedPanel } from './RecommendedPanel';
import type { Roadmap } from '@/data/platform/content';

/**
 * trace - the route north.
 *
 * One page per tab, driven by the URL, so the sub-nav in the header and the
 * content below it can never disagree. Previously `/trace` carried its own
 * roadmaps/courses toggle while the zone tabs above it pointed at two empty
 * placeholder routes.
 */
export function TraceView() {
  const pathname = usePathname();
  const snap = useSnapshot();

  const tab = pathname.startsWith('/trace/map')
    ? 'map'
    : pathname.startsWith('/trace/courses')
      ? 'courses'
      : 'roadmaps';

  const lead =
    tab === 'map'
      ? 'Every skill North tracks, and what each one is waiting on. Finishing the lessons of a skill opens the ones below it.'
      : tab === 'courses'
        ? 'The full library. Pick anything - a course is a short set of lessons that ends in an assessment.'
        : 'A roadmap is a set of courses in a fixed order. Follow one and you never have to guess what comes next.';

  return (
    <Page rail={<TraceRail snap={snap} />}>
      <PageHeader zone="trace" title="Your skill path" lead={lead} />
      <ZoneTabs />

      {tab !== 'courses' && <RecommendedPanel />}
      {tab !== 'courses' && <PlanPanel />}
      {tab === 'roadmaps' && (
        <ContentGate>
          <Roadmaps />
        </ContentGate>
      )}
      {tab === 'courses' && (
        <ContentGate>
          <Library snap={snap} />
        </ContentGate>
      )}
      {tab === 'map' && <SkillMap />}
    </Page>
  );
}

/** A catalogue that has not loaded, or failed to, is not an empty catalogue. */
function ContentGate({ children }: { children: ReactNode }) {
  const hydrated = useContentStore((s) => s.hydrated);
  const loadFailed = useContentStore((s) => s.loadFailed);
  const refresh = useContentStore((s) => s.refresh);

  if (hydrated) return <>{children}</>;
  if (!loadFailed) {
    return (
      <p role="status" className="py-16 text-center text-[13px] text-[var(--ink-2)]">
        Loading the library...
      </p>
    );
  }
  return (
    <div className="flex flex-col items-center">
      <EmptyState
        icon={RefreshCw}
        hue="salmon"
        title="Could not load the library"
        body="Something went wrong reaching the server. Your progress is safe."
        className="w-full"
      />
      <button
        type="button"
        onClick={() => void refresh()}
        className="mt-3 rounded-full bg-[var(--active)] px-4 py-2 text-[12.5px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
      >
        Try again
      </button>
    </div>
  );
}

/* ── roadmaps ─────────────────────────────────────────────────────────────── */

function Roadmaps() {
  const roadmaps = useContentStore((s) => s.roadmaps);

  if (roadmaps.length === 0) {
    return (
      <EmptyState
        icon={Route}
        hue="blue"
        title="No roadmaps published yet"
        body="Roadmaps are ordered sets of courses. Until your college publishes one, the library is browsable by topic."
        action={{ label: 'Browse the library', href: '/trace/courses' }}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
      {roadmaps.map((rm) => (
        <RoadmapCard key={rm.id} roadmap={rm} />
      ))}
    </div>
  );
}

function RoadmapCard({ roadmap }: { roadmap: Roadmap }) {
  const courses = useContentStore((s) => s.courses);
  const snap = useSnapshot();

  const steps = roadmap.steps.map((step) => {
    const cp = snap.courses.all.find((c) => c.course.id === step.courseId);
    return { step, cp, title: cp?.course.title ?? courses.find((c) => c.id === step.courseId)?.title };
  });

  const doneCount = steps.filter((s) => s.cp?.complete).length;
  const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;
  const nextIndex = steps.findIndex((s) => !s.cp?.complete);
  const minutesLeft = steps
    .filter((s) => !s.cp?.complete)
    .reduce((sum, s) => sum + (s.cp?.minutesLeft ?? 0), 0);

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.21, 0.6, 0.35, 1] }}
      className="flex flex-col rounded-[24px] p-[18px]"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <h3 className="text-[16px] font-bold text-[var(--ink)]">{roadmap.title}</h3>
      <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">{roadmap.blurb}</p>

      <div className="mt-4">
        <Meter
          value={pct}
          hue={pct === 100 ? 'mint' : 'blue'}
          caption={
            pct === 100
              ? 'Roadmap complete'
              : `${doneCount} of ${steps.length} courses · about ${formatMinutes(minutesLeft)} left`
          }
        />
      </div>

      <ol className="mt-4 flex flex-col gap-0.5">
        {steps.map(({ step, cp, title }, i) => {
          const done = !!cp?.complete;
          const next = i === nextIndex;
          const later = !done && !next;
          return (
            <li key={step.courseId}>
              <Link
                href={`/trace/course/${step.courseId}`}
                className="flex items-center gap-2.5 rounded-[12px] px-2 py-2 transition-colors hover:bg-[var(--panel-2)]"
              >
                <span className="shrink-0">
                  {done ? (
                    <CheckCircle2 size={15} className="text-[var(--ink)]" />
                  ) : next ? (
                    <Circle size={15} strokeWidth={2.6} className="text-[var(--ink)]" />
                  ) : (
                    <Lock size={13} className="text-[var(--ink-3)]" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className="block truncate text-[13px]"
                    style={{
                      color: later ? 'var(--ink-3)' : 'var(--ink)',
                      fontWeight: next ? 700 : 500,
                    }}
                  >
                    {i + 1}. {title ?? step.courseId}
                  </span>
                  {step.note && (
                    <span className="block truncate text-[11px] text-[var(--ink-3)]">
                      {step.note}
                    </span>
                  )}
                </span>
                {next && (
                  <span className="shrink-0 rounded-full bg-[var(--active)] px-2 py-0.5 text-[10px] font-bold text-[var(--active-fg)]">
                    next
                  </span>
                )}
                {cp && cp.started && !done && (
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[var(--ink-2)]">
                    {cp.pct}%
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </motion.article>
  );
}

/* ── library ──────────────────────────────────────────────────────────────── */

type LevelFilter = 'all' | 'beginner' | 'intermediate' | 'advanced';

function Library({ snap }: { snap: ReturnType<typeof useSnapshot> }) {
  const topics = useContentStore((s) => s.topics);
  const [topicId, setTopicId] = useState('all');
  const [level, setLevel] = useState<LevelFilter>('all');

  const topicIds = useMemo(() => topics.map((t) => t.id), [topics]);

  const topicOptions: PillOption[] = [
    { value: 'all', label: 'All topics', count: snap.courses.all.length },
    ...topics.map((t) => ({
      value: t.id,
      label: t.name,
      count: snap.courses.all.filter((c) => c.course.topicId === t.id).length,
    })),
  ];

  const levelOptions: PillOption[] = (
    ['all', 'beginner', 'intermediate', 'advanced'] as LevelFilter[]
  ).map((l) => ({
    value: l,
    label: l === 'all' ? 'Any level' : l[0].toUpperCase() + l.slice(1),
  }));

  const shown = snap.courses.all.filter(
    (c) =>
      (topicId === 'all' || c.course.topicId === topicId) &&
      (level === 'all' || c.course.level === level),
  );

  const activeTopic = topics.find((t) => t.id === topicId);

  return (
    <>
      <div className="flex flex-col gap-2.5">
        <Pills
          options={topicOptions}
          value={topicId}
          onChange={setTopicId}
          layoutId="trace-topic"
          ariaLabel="Filter by topic"
        />
        <Pills
          options={levelOptions}
          value={level}
          onChange={(v) => setLevel(v as LevelFilter)}
          layoutId="trace-level"
          size="sm"
          ariaLabel="Filter by difficulty"
        />
      </div>

      <Section
        title={activeTopic ? activeTopic.name : 'All courses'}
        hint={
          activeTopic
            ? activeTopic.blurb
            : `${shown.length} course${shown.length === 1 ? '' : 's'} · ${snap.courses.completed.length} finished · ${snap.courses.inProgress.length} in progress`
        }
        className="mt-5"
      >
        {shown.length === 0 ? (
          <EmptyState
            icon={Map}
            hue="blue"
            title="Nothing matches those filters"
            body="Try a different topic or clear the level filter. Every published course shows up under “All topics”."
            size="inline"
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((cp) => (
              <CourseTile key={cp.course.id} cp={cp} hue={topicHue(topicIds, cp.course.topicId)} />
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
