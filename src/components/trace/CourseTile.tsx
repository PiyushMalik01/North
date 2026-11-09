'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, CheckCircle2, Clock3, Layers } from 'lucide-react';
import { Meter } from '@/components/app/ui/Meter';
import { INK, PASTEL, inkAlpha, type PastelKey } from '@/components/app/ui/palette';
import { formatMinutes, type CourseProgress } from '@/lib/dashboard/metrics';

/**
 * One course, shown the same way everywhere it appears.
 *
 * The meta line is the honest one: how many lessons, how long they take, what
 * the course is worth, and how far in you are. No ratings and no learner counts
 * — North has no ratings and no learner counts.
 */
export function CourseTile({
  cp,
  hue,
  resume = false,
  className,
}: {
  cp: CourseProgress;
  hue: PastelKey;
  /** Labels the meter "Resume" when this is a course you are mid-way through. */
  resume?: boolean;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const pal = PASTEL[hue];
  const { course, materials, done, pct, minutesLeft, complete, started } = cp;
  const totalMinutes = materials.reduce((sum, m) => sum + m.minutes, 0);

  return (
    <Link href={`/trace/course/${course.id}`} className={`block h-full ${className ?? ''}`}>
      <motion.article
        whileHover={reduce ? undefined : { y: -4 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        className="relative flex h-full min-h-[178px] flex-col overflow-hidden rounded-[24px] p-[18px]"
        style={{ background: pal.fill, color: INK }}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] bg-white">
            {complete ? (
              <CheckCircle2 size={19} strokeWidth={2} />
            ) : (
              <Layers size={18} strokeWidth={1.9} />
            )}
          </span>
          <span className="mt-3 text-[12.5px] font-bold capitalize">{course.level}</span>
          <span className="ml-auto mt-2 rounded-full bg-white px-2.5 py-1.5 text-[11.5px] font-bold">
            +{course.xp} xp
          </span>
        </div>

        <h3 className="mt-4 text-[17.5px] font-bold leading-[1.25]">{course.title}</h3>
        <p
          className="mt-1 line-clamp-2 text-[12.5px] leading-[1.45]"
          style={{ color: inkAlpha(0.62) }}
        >
          {course.summary}
        </p>

        <div className="mt-auto pt-3">
          {started || complete ? (
            <Meter
              value={complete ? 100 : pct}
              on="ink"
              height={5}
              label={resume && !complete ? 'Resume' : undefined}
              caption={
                complete
                  ? 'Finished'
                  : `${done} of ${materials.length} lessons · ${formatMinutes(minutesLeft)} left`
              }
            />
          ) : (
            <p
              className="flex items-center gap-3 text-[11.5px] font-bold"
              style={{ color: inkAlpha(0.6) }}
            >
              <span className="flex items-center gap-1">
                <BookOpen size={12} strokeWidth={2.2} />
                {materials.length} lesson{materials.length === 1 ? '' : 's'}
              </span>
              <span className="flex items-center gap-1">
                <Clock3 size={12} strokeWidth={2.2} />
                {formatMinutes(totalMinutes)}
              </span>
            </p>
          )}
        </div>
      </motion.article>
    </Link>
  );
}

/** Stable pastel per topic, so a course keeps its colour across screens. */
const TOPIC_HUES: PastelKey[] = ['blue', 'purple', 'salmon', 'mint', 'peach', 'gold', 'pink'];
export function topicHue(topicIds: string[], topicId: string): PastelKey {
  const i = topicIds.indexOf(topicId);
  return TOPIC_HUES[(i < 0 ? 0 : i) % TOPIC_HUES.length];
}
