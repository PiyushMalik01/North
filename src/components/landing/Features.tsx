'use client';

import { cn } from '@/lib/utils';
import { useGsapReveal } from '@/hooks/useGsapReveal';
import { STORY } from '@/data/storyScript';
import { FeatureRow, type FeaturePainting } from './FeatureRow';

const art = (i: number, x: number, y: number, zoom = 1): FeaturePainting => ({
  src: STORY[i].src, alt: STORY[i].alt, focus: { x, y }, zoom,
});

const rows = [
  {
    art: art(2, 0.5, 0.5),
    items: [
      {
        label: 'Skill Trees',
        title: 'Know exactly what to learn next',
        description:
          'Prerequisite-mapped paths replace random tutorials. Follow a clear sequence from beginner to job-ready in any domain.',
      },
      {
        label: 'AI Guidance',
        title: 'Personalized, not one-size-fits-all',
        description:
          'AI recommends your learning path based on where you are and where you want to go. Code hints when you\'re stuck, not lectures.',
      },
    ],
  },
  {
    art: art(1, 0.5, 0.55),
    items: [
      {
        label: 'Assessments',
        title: 'Prove it, don\'t just claim it',
        description:
          'Coding challenges, reasoning tasks, and rapid quizzes that verify real capability - not video completion badges.',
      },
      {
        label: 'Skill Profile',
        title: 'A profile recruiters actually read',
        description:
          'Verified skill depth, project evidence, and growth trajectory. Not a keyword list on a PDF.',
      },
    ],
  },
  {
    art: art(0, 0.45, 0.5),
    items: [
      {
        label: 'Gamification',
        title: 'Stay consistent without burning out',
        description:
          'Depth, execution, consistency, collaboration - tracked attributes with streaks and quests that keep momentum.',
      },
      {
        label: 'Career',
        title: 'Get found by companies that care',
        description:
          'Employers search by verified skills, not keywords. Your profile speaks before your resume does.',
      },
    ],
  },
];

export const Features = () => {
  const headingRef = useGsapReveal<HTMLDivElement>();

  return (
    <section id="features" className="relative scroll-mt-24 pt-20 lg:pt-36">
      <div ref={headingRef} className="mx-auto mb-14 max-w-[1280px] px-6 md:px-12 lg:mb-20">
        <p className="mb-4 text-sm font-medium uppercase tracking-[0.1em] text-[var(--text-secondary)]">
          What you get
        </p>
        <h2 className={cn(
          'font-bold text-[var(--text-primary)]',
          'text-[clamp(2.5rem,5.2vw+0.75rem,5.25rem)] leading-[0.98] tracking-[-0.04em]'
        )}>
          One platform.
          <br />
          Zero guesswork.
        </h2>
      </div>

      <div>
        {rows.map((row) => (
          <FeatureRow key={row.items[0].label} art={row.art}>
            {row.items.map((f) => (
              <div
                key={f.title}
                tabIndex={0}
                role="group"
                aria-label={f.title}
                className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-8 focus-visible:ring-offset-transparent"
              >
                <span className="text-sm font-medium uppercase tracking-[0.1em] text-[var(--accent-text)]">
                  {f.label}
                </span>
                <h3 className="mb-4 mt-3 text-[clamp(1.75rem,2.6vw+0.75rem,3rem)] font-bold leading-[1.05] tracking-[-0.03em] text-[var(--text-primary)] [text-shadow:0_2px_24px_var(--background)]">
                  {f.title}
                </h3>
                <p className="max-w-[480px] text-base leading-[1.65] text-[var(--text-primary)]/85 lg:text-lg">
                  {f.description}
                </p>
              </div>
            ))}
          </FeatureRow>
        ))}
      </div>
    </section>
  );
};
