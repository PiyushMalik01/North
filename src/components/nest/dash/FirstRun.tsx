'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, BookOpen, Clock3, Compass, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { Section } from '@/components/app/ui/Page';
import { INK, PASTEL, inkAlpha, type PastelKey } from '@/components/app/ui/palette';
import { formatMinutes, type Snapshot } from '@/lib/dashboard/metrics';

/**
 * What a brand new account sees instead of four tiles of zeroes.
 *
 * A dashboard is only readable once you have data in it, and pre-filling that
 * data with fiction is how the old version dodged the problem. This explains
 * the loop the product runs on in four steps, then hands over two or three real
 * beginner courses to start it with.
 */

const STEPS: { icon: typeof BookOpen; hue: PastelKey; zone: string; title: string; body: string }[] = [
  {
    icon: BookOpen,
    hue: 'blue',
    zone: 'trace',
    title: 'Learn a course',
    body: 'Short lessons, in the order that builds on itself. Each one you tick off is logged.',
  },
  {
    icon: ShieldCheck,
    hue: 'salmon',
    zone: 'prove',
    title: 'Prove you know it',
    body: 'A course ends in a real assessment. Passing is the only way a skill counts.',
  },
  {
    icon: Compass,
    hue: 'mint',
    zone: 'trace',
    title: 'Unlock what is next',
    body: 'Passing opens the nodes that depend on it, so the map grows as you go.',
  },
  {
    icon: TrendingUp,
    hue: 'gold',
    zone: 'halo',
    title: 'Build a record',
    body: 'XP, streak and badges add up to a profile you can actually show a recruiter.',
  },
];

export function FirstRun({ snap }: { snap: Snapshot }) {
  const reduce = useReducedMotion();
  const starters = snap.courses.all
    .filter((c) => c.course.level === 'beginner')
    .slice(0, 3);
  const picks = starters.length > 0 ? starters : snap.courses.all.slice(0, 3);

  return (
    <>
      <Section
        title="How North works"
        hint="Four steps, and they repeat. It takes about ten minutes to go round once."
        className="mt-7"
      >
        <ol className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            const pal = PASTEL[step.hue];
            return (
              <motion.li
                key={step.title}
                initial={reduce ? false : { y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.05 * i, ease: [0.21, 0.6, 0.35, 1] }}
                className="flex flex-col rounded-[22px] p-[18px]"
                style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-[14px]"
                    style={{ background: pal.fill, color: INK }}
                  >
                    <Icon size={18} strokeWidth={1.9} />
                  </span>
                  <span className="text-[22px] font-extrabold leading-none text-[var(--ink-3)]">
                    {i + 1}
                  </span>
                </div>
                <p className="mt-3.5 text-[14.5px] font-bold text-[var(--ink)]">{step.title}</p>
                <p className="mt-1 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">{step.body}</p>
                <p className="mt-2.5 text-[11px] font-bold lowercase text-[var(--ink-3)]">
                  in {step.zone}
                </p>
              </motion.li>
            );
          })}
        </ol>
      </Section>

      <Section
        title="Start with one of these"
        hint="Beginner courses from your library. You can change direction at any point."
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {picks.map((cp, i) => {
            const minutes = cp.materials.reduce((sum, m) => sum + m.minutes, 0);
            const hue: PastelKey = (['purple', 'peach', 'mint'] as PastelKey[])[i % 3];
            return (
              <Link key={cp.course.id} href={`/trace/course/${cp.course.id}`} className="block">
                <motion.article
                  whileHover={reduce ? undefined : { y: -4 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 24 }}
                  className="flex h-full flex-col rounded-[22px] p-[18px]"
                  style={{ background: PASTEL[hue].fill, color: INK }}
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.1em]" style={{ color: inkAlpha(0.55) }}>
                    {cp.course.level}
                  </span>
                  <p className="mt-2 text-[16.5px] font-bold leading-[1.25]">{cp.course.title}</p>
                  <p className="mt-1 text-[12.5px] leading-[1.45]" style={{ color: inkAlpha(0.62) }}>
                    {cp.course.summary}
                  </p>
                  <p
                    className="mt-auto flex items-center gap-3 pt-4 text-[11.5px] font-bold"
                    style={{ color: inkAlpha(0.6) }}
                  >
                    <span className="flex items-center gap-1">
                      <BookOpen size={12} strokeWidth={2.2} />
                      {cp.materials.length} lessons
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock3 size={12} strokeWidth={2.2} />
                      {formatMinutes(minutes)}
                    </span>
                  </p>
                </motion.article>
              </Link>
            );
          })}
        </div>

        <Link
          href="/diagnostic"
          className="mt-3.5 flex items-center gap-3 rounded-[22px] p-4 transition-transform hover:scale-[1.005]"
          style={{ background: 'var(--panel)', border: '1px dashed var(--line-2)' }}
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px]"
            style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
          >
            <Sparkles size={17} strokeWidth={1.9} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-bold text-[var(--ink)]">
              Not sure where you stand?
            </span>
            <span className="block text-[12px] text-[var(--ink-2)]">
              Take the diagnostic and North will skip you past what you already know.
            </span>
          </span>
          <ArrowRight size={16} strokeWidth={2.2} className="shrink-0 text-[var(--ink-2)]" />
        </Link>
      </Section>
    </>
  );
}
