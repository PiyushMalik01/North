'use client';

import { cn } from '@/lib/utils';
import { useGsapReveal } from '@/hooks/useGsapReveal';
import { useStaggerReveal } from '@/hooks/useStaggerReveal';
import { PixelMosaic } from '@/components/shared/mosaic/PixelMosaic';
import { STORY } from '@/data/storyScript';

const rows = [
  { old: 'Random YouTube tutorials', north: 'Prerequisite-mapped skill trees' },
  { old: 'Certificates nobody verifies', north: 'Assessed, verified skill proof' },
  { old: 'One GPA number for everything', north: 'Granular skill depth tracking' },
  { old: '"Top 10 skills" listicles', north: 'AI-personalized learning paths' },
  { old: 'Resume keyword stuffing', north: 'Dynamic skill profile for recruiters' },
];

export const Differentiator = () => {
  const headingRef = useGsapReveal<HTMLDivElement>();
  const tableRef = useStaggerReveal<HTMLDivElement>({ stagger: 0.07 });

  return (
    <section className="scene-dark relative scroll-mt-24 overflow-hidden bg-[var(--background)] py-20 lg:py-36">
      {/* Resolution is the argument: the old way is coarse, grey and noisy; North is sharp. */}
      <PixelMosaic
        src={STORY[0].src}
        alt={STORY[0].alt}
        cell={1}
        reducedCell={1}
        focus={{ x: 0.4, y: 0.5 }}
        split={{ at: 0.5, cell: 28 }}
        grain={0.2}
      />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-[var(--background)]/55 backdrop-grayscale" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-[var(--background)]/40" />
      <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[var(--accent)]/60" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[var(--background)] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[var(--background)] to-transparent" />

      <div className="relative z-10 mx-auto max-w-[1280px] px-6 md:px-12">
        <div ref={headingRef} className="mb-12 text-center lg:mb-20">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.1em] text-[var(--text-primary)]/80">
            Why North is different
          </p>
          <h2 className={cn(
            'font-bold text-[var(--text-primary)] [text-shadow:0_2px_30px_var(--background)]',
            'text-[clamp(2.5rem,5.2vw+0.75rem,5.25rem)] leading-[0.98] tracking-[-0.04em]'
          )}>
            Not another
            <br />
            course platform.
          </h2>
        </div>

        <div ref={tableRef}>
          {rows.map((r) => (
            <div
              key={r.old}
              className="grid grid-cols-2 border-t border-[var(--text-primary)]/20 py-5 lg:py-7"
            >
              <p className="pr-4 text-base font-medium leading-snug text-[var(--text-primary)]/70 line-through decoration-[var(--text-primary)]/40 [text-shadow:0_1px_14px_var(--background)] sm:text-xl lg:pr-12 lg:text-3xl">
                {r.old}
              </p>
              <p className="pl-4 text-base font-bold leading-snug text-[var(--text-primary)] [text-shadow:0_1px_16px_var(--background)] sm:text-xl lg:pl-12 lg:text-3xl">
                {r.north}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
