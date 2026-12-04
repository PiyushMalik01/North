'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { gsap } from '@/lib/gsap';
import { useGsapReveal } from '@/hooks/useGsapReveal';
import { PixelMosaic } from '@/components/shared/mosaic/PixelMosaic';
import { STORY } from '@/data/storyScript';
import Link from 'next/link';

// Arrival: scene1's star and horizon at fine cells (the hi-res frame, so it can stay this sharp).
const arrival = STORY[0];
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

export const CTA = () => {
  const ref = useGsapReveal<HTMLDivElement>();
  const glow = useRef<HTMLDivElement>(null);

  // The star glows: a slow breath. Reduced motion keeps it lit and still.
  useEffect(() => {
    if (!glow.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tween = gsap.fromTo(glow.current, { scale: 0.85, opacity: 0.7 },
      { scale: 1.2, opacity: 1, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    return () => { tween.kill(); };
  }, []);

  return (
    <section className="scene-dark relative isolate flex min-h-[100svh] scroll-mt-24 items-end overflow-hidden bg-[var(--background)] pb-20 pt-32 lg:pb-28">

      <PixelMosaic
        src={arrival.src}
        alt={arrival.alt}
        cell={2}
        mobileCell={3}
        reducedCell={2}
        focus={{ x: 0.5, y: 0.5 }}
        mobileFocus={{ x: 0.4, y: 0.5 }}
      />
      <div className="pointer-events-none absolute left-[35%] top-[37%] -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
        <div
          ref={glow}
          className="size-44 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent)_60%,transparent)_0%,color-mix(in_srgb,var(--accent)_18%,transparent)_38%,transparent_68%)] mix-blend-screen md:size-64"
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[var(--background)] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[75%] bg-gradient-to-t from-[var(--background)] via-[var(--background)]/90 to-transparent" />

      <div
        ref={ref}
        className="relative z-10 mx-auto w-full max-w-[880px] px-6 text-center md:px-12"
      >
        <h2 className={cn(
          'font-bold text-[var(--text-primary)]',
          'text-[clamp(2.5rem,5.2vw+0.75rem,5.25rem)] leading-[0.98] tracking-[-0.04em]'
        )}>
          Ready to stop guessing?
        </h2>
        <p className="mx-auto mt-6 max-w-[560px] text-lg leading-[1.6] text-[var(--text-primary)]/85">
          Map your skills. Track real progress. Walk into interviews knowing
          exactly what you bring to the table.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            className={cn(
              'inline-flex items-center justify-center group',
              'h-12 px-7 rounded-lg text-base font-medium',
              'bg-[var(--accent)] text-[var(--accent-fg)]',
              'hover:bg-[var(--accent-hover)]',
              'transition-all duration-150 active:translate-y-px',
              focusRing
            )}
          >
            Start Free
            <svg className="w-4 h-4 ml-1.5 transition-transform duration-150 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
          <Link
            href="/blog"
            className={cn(
              'inline-flex items-center justify-center',
              'h-12 px-7 rounded-lg text-base font-medium',
              'text-[var(--text-primary)] border border-[var(--border-hover)] bg-[var(--background)]/50',
              'hover:border-[var(--text-secondary)] hover:bg-[var(--surface-1)]',
              'transition-all duration-150 active:translate-y-px',
              focusRing
            )}
          >
            Read Our Research
          </Link>
        </div>
        <p className="mt-6 text-sm tracking-[0.02em] text-[var(--text-primary)]/75">
          No credit card. No syllabus. Just pick a direction.
        </p>
      </div>
    </section>
  );
};
