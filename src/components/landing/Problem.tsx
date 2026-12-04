'use client';

import { cn } from '@/lib/utils';
import { useGsapReveal } from '@/hooks/useGsapReveal';
import { useStaggerReveal } from '@/hooks/useStaggerReveal';
import Image from 'next/image';
import { PixelMosaic } from '@/components/shared/mosaic/PixelMosaic';
import { STORY } from '@/data/storyScript';

const painPoints = [
  {
    before: 'You finish a course',
    after: 'but can\'t build the thing it was supposed to teach you.',
  },
  {
    before: 'You check LinkedIn',
    after: 'and everyone seems three steps ahead - except they\'re guessing too.',
  },
  {
    before: 'You Google "what to learn"',
    after: 'and get 47 lists that contradict each other.',
  },
];

export const Problem = () => {
  const headingRef = useGsapReveal<HTMLDivElement>();
  const listRef = useStaggerReveal<HTMLDivElement>({ stagger: 0.12 });
  const imageRef = useGsapReveal<HTMLDivElement>({ from: { opacity: 0, scale: 0.92 }, to: { opacity: 1, scale: 1 } });

  return (
    <section className="scene-dark relative overflow-hidden bg-[var(--background)] py-20 lg:py-36">
      {/* The blizzard, kept deliberately coarse and noisy: this is the noise the product clears. */}
      <PixelMosaic
        src={STORY[1].src}
        alt={STORY[1].alt}
        cell={18}
        mobileCell={16}
        reducedCell={12}
        focus={{ x: 0.5, y: 0.6 }}
        grain={0.2}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--background)]/85 via-[var(--background)]/55 to-[var(--background)]/15" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[var(--background)] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--background)] to-transparent" />
      <div className="relative z-10 mx-auto max-w-[1280px] px-6 md:px-12">
        <div className="flex flex-col gap-12 lg:flex-row lg:items-center lg:gap-20">
          <div className="flex-1">
            <div ref={headingRef} className="mb-10 lg:mb-14">
              <p className="mb-4 text-sm font-medium uppercase tracking-[0.1em] text-[var(--problem-red)]">
                The real problem
              </p>
              <h2 className={cn(
                'font-bold text-[var(--text-primary)]',
                'text-[clamp(2.5rem,5.2vw+0.75rem,5.25rem)] leading-[0.98] tracking-[-0.04em]'
              )}>
                You don&apos;t lack talent.
                <br />
                You lack a <span className="text-[var(--problem-red)]">map.</span>
              </h2>
              <p className="mt-6 max-w-[540px] text-lg leading-[1.6] text-[var(--text-primary)]/85">
                Indian colleges hand you a syllabus, not a skill roadmap. So you
                graduate with a degree but no proof of what you can actually do.
              </p>
            </div>

            <div ref={listRef}>
              {painPoints.map((point) => (
                <div
                  key={point.before}
                  className="group border-t border-[var(--problem-red)]/35 py-5 transition-colors duration-200 hover:border-[var(--problem-red)]"
                >
                  <p className="text-xl font-semibold tracking-[-0.01em] text-[var(--text-primary)] lg:text-2xl">
                    {point.before}
                  </p>
                  <p className="mt-1 text-base leading-[1.55] text-[var(--text-primary)]/75 lg:text-lg">
                    {point.after}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right - the red pixel card */}
          <div ref={imageRef} className="w-full shrink-0 lg:w-[40%]">
            <div className="relative overflow-hidden rounded-2xl border-2 border-[var(--problem-red)]/30">
              <Image
                src="/images/compass.gif"
                alt="Animated illustration of a person stuck between rigid walls - representing feeling trapped in the education system"
                width={560}
                height={400}
                className="h-auto w-full"
                unoptimized
              />
              <p className="absolute bottom-3 left-4 text-sm font-medium text-white/85">
                Feels familiar?
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
