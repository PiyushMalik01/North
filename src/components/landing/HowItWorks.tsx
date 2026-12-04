'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { gsap } from '@/lib/gsap';
import { useGsapReveal } from '@/hooks/useGsapReveal';
import { PixelMosaic } from '@/components/shared/mosaic/PixelMosaic';
import { STORY } from '@/data/storyScript';
import { PathStar } from './PathStar';

const steps = [
  {
    num: '01',
    title: 'Pick a direction',
    description: 'Tell North your interests and goals. AI recommends a skill tree tailored to where you want to go.',
  },
  {
    num: '02',
    title: 'Learn with structure',
    description: 'Follow prerequisite-mapped paths with curated content and AI assistance when you\'re stuck.',
  },
  {
    num: '03',
    title: 'Prove what you know',
    description: 'Complete coding challenges, reasoning tasks, and projects. Not video completions - real proof.',
  },
  {
    num: '04',
    title: 'Show up ready',
    description: 'Your dynamic skill profile speaks for itself. Recruiters see verified depth, not a keyword list.',
  },
];

/** Where each step sits on the desktop path (left %, top %), and how far along the path it lights up. */
const POS = [
  { cls: 'left-[5%] top-[62%]', at: 0.05 },
  { cls: 'left-[28%] top-[44%]', at: 0.28 },
  { cls: 'left-[51%] top-[26%]', at: 0.51 },
  { cls: 'left-[74%] top-[8%]', at: 0.74 },
];
const PIXEL_RAIL = 'bg-[repeating-linear-gradient(to_bottom,var(--accent)_0_7px,transparent_7px_8px)]';
const nodeCls = 'block h-4 w-4 bg-[var(--accent)] shadow-[0_0_0_4px_var(--background)] transition-colors duration-300 data-[off]:bg-[var(--text-secondary)]';
const numCls = 'text-5xl font-bold leading-none tracking-[-0.04em] text-[var(--accent-text)] transition-colors duration-300 data-[off]:text-[var(--text-secondary)] lg:text-6xl';

function StepText({ i }: { i: number }) {
  const s = steps[i];
  return (
    <>
      <span data-lit={i} className={numCls}>{s.num}</span>
      <h3 className="mb-2 mt-3 text-2xl font-bold leading-tight tracking-[-0.02em] text-[var(--text-primary)] [text-shadow:0_2px_20px_var(--background)] lg:text-3xl">
        {s.title}
      </h3>
      <p className="text-base leading-[1.6] text-[var(--text-primary)]/85 lg:text-lg">{s.description}</p>
    </>
  );
}

export const HowItWorks = () => {
  const headingRef = useGsapReveal<HTMLDivElement>();
  const trackRef = useRef<HTMLDivElement>(null);

  // The pixel path draws from 01 to the star as you scroll. No JS or reduced motion: fully drawn.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(track);
      const lit = q('[data-lit]');
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: track, start: 'top 75%', end: 'bottom 55%', scrub: 0.6,
          onUpdate: (self) => {
            const wide = window.matchMedia('(min-width: 1024px)').matches;
            lit.forEach((n) => {
              const i = Number((n as HTMLElement).dataset.lit);
              const at = wide ? POS[i].at : i * 0.26 + 0.02;
              n.toggleAttribute('data-off', self.progress < at);
            });
          },
        },
      });
      tl.fromTo(q('[data-path-h]'), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', ease: 'none', duration: 1 }, 0)
        .fromTo(q('[data-path-v]'), { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', ease: 'none', duration: 1 }, 0)
        .fromTo(q('[data-path-star]'), { autoAlpha: 0.2, scale: 0.7 }, { autoAlpha: 1, scale: 1, ease: 'back.out(2)', duration: 0.12 }, 0.88);
      lit.forEach((n) => n.toggleAttribute('data-off', true));
    }, track);
    return () => ctx.revert();
  }, []);

  return (
    <section className="scene-dark relative scroll-mt-24 overflow-hidden bg-[var(--background)] py-20 lg:py-36">
      <PixelMosaic
        src={STORY[4].src}
        alt={STORY[4].alt}
        cell={8}
        mobileCell={10}
        reducedCell={5}
        focus={{ x: 0.5, y: 0.5 }}
        className="-scale-x-100"
      />
      <div className="pointer-events-none absolute inset-0 bg-[var(--background)]/40" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[var(--background)] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[var(--background)] to-transparent" />

      <div className="relative z-10 mx-auto max-w-[1280px] px-6 md:px-12">
        <div ref={headingRef} className="mb-14 lg:mb-8">
          <p className="mb-4 text-sm font-medium uppercase tracking-[0.1em] text-[var(--text-secondary)]">
            How it works
          </p>
          <h2 className={cn(
            'font-bold text-[var(--text-primary)]',
            'text-[clamp(2.5rem,5.2vw+0.75rem,5.25rem)] leading-[0.98] tracking-[-0.04em]'
          )}>
            Four steps.
            <br />
            No guesswork.
          </h2>
        </div>

        <div ref={trackRef}>
          {/* Desktop: the four steps are waypoints on a path that climbs to the star */}
          <div className="relative hidden h-[640px] lg:block">
            <svg
              data-path-h
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 h-full w-full overflow-visible"
            >
              <polyline
                points="5,62 28,44 51,26 74,8 94,3"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="7"
                strokeDasharray="7 2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {POS.map((p, i) => (
              <div key={steps[i].num} className={cn('absolute w-[21%]', p.cls)}>
                <span data-lit={i} className={cn(nodeCls, '-ml-2 -mt-2')} />
                <div className="mt-6"><StepText i={i} /></div>
              </div>
            ))}
            <PathStar className="absolute left-[93%] top-[-1%] h-14 w-14" />
          </div>

          {/* Mobile and tablet: a rail down the left edge, steps as waypoints */}
          <div className="relative lg:hidden">
            <div className="absolute bottom-10 left-[7px] top-3 w-[7px]" aria-hidden="true">
              <div data-path-v className={cn('h-full w-full', PIXEL_RAIL)} />
            </div>
            <ol className="space-y-12 pl-12">
              {steps.map((s, i) => (
                <li key={s.num} className="relative">
                  <span data-lit={i} className={cn(nodeCls, 'absolute -left-[3.2rem] top-2 h-[19px] w-[19px]')} />
                  <StepText i={i} />
                </li>
              ))}
            </ol>
            <PathStar className="mt-8 h-12 w-12" />
          </div>
        </div>
      </div>
    </section>
  );
};
