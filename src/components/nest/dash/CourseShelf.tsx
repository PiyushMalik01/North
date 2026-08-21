'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, BookOpen } from 'lucide-react';
import { useContentStore } from '@/store/contentStore';
import { Section } from '@/components/app/ui/Page';
import { Pills, type PillOption } from '@/components/app/ui/Pills';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { CourseTile, topicHue } from '@/components/trace/CourseTile';
import type { Snapshot } from '@/lib/dashboard/metrics';

/**
 * The course area of the dashboard, wired to the real library.
 *
 * It used to be six invented tracks with invented ratings and learner counts
 * ("9,530 learners", "4.8"), every one of them linking to the same page. These
 * are the courses that actually exist, filtered by the topics that actually
 * exist, showing what helps you choose: length, reward, and how far in you are.
 */
export function CourseShelf({ snap }: { snap: Snapshot }) {
  const topics = useContentStore((s) => s.topics);
  const [topicId, setTopicId] = useState('all');

  const topicIds = useMemo(() => topics.map((t) => t.id), [topics]);

  const options: PillOption[] = useMemo(
    () => [
      { value: 'all', label: 'All', count: snap.courses.all.length },
      ...topics.map((t) => ({
        value: t.id,
        label: t.name,
        count: snap.courses.all.filter((c) => c.course.topicId === t.id).length,
      })),
    ],
    [topics, snap.courses.all],
  );

  const shown =
    topicId === 'all'
      ? snap.courses.all
      : snap.courses.all.filter((c) => c.course.topicId === topicId);
  const activeTopic = topics.find((t) => t.id === topicId);

  return (
    <>
      {snap.courses.inProgress.length > 0 && (
        <Section
          title="Pick up where you left off"
          hint="Courses you have started but not finished."
          action={<SeeAll href="/trace/courses" />}
        >
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {snap.courses.inProgress.slice(0, 2).map((cp) => (
              <CourseTile
                key={cp.course.id}
                cp={cp}
                hue={topicHue(topicIds, cp.course.topicId)}
                resume
              />
            ))}
          </div>
        </Section>
      )}

      <Section
        title={snap.courses.inProgress.length > 0 ? 'More from the library' : 'Start a course'}
        hint={
          activeTopic
            ? activeTopic.blurb
            : 'Every course is a short set of lessons that ends in an assessment.'
        }
        action={<SeeAll href="/trace/courses" />}
      >
        <Pills
          options={options}
          value={topicId}
          onChange={setTopicId}
          layoutId="dash-topic-pill"
          ariaLabel="Filter courses by topic"
          className="mb-4"
        />

        {shown.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No courses in this topic yet"
            body="Nothing has been published here. Try another topic, or follow a roadmap to get an ordered path instead."
            action={{ label: 'Browse roadmaps', href: '/trace' }}
            size="inline"
          />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <AnimatePresence mode="popLayout">
              {shown.slice(0, 6).map((cp) => (
                <motion.div
                  key={cp.course.id}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.22, ease: [0.21, 0.6, 0.35, 1] }}
                >
                  <CourseTile cp={cp} hue={topicHue(topicIds, cp.course.topicId)} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </Section>
    </>
  );
}

function SeeAll({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-1 text-[12.5px] font-bold text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
    >
      See all
      <ArrowRight size={13} strokeWidth={2.4} />
    </Link>
  );
}
