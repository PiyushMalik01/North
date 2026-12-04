'use client';

import { useRef } from 'react';
import { preload } from 'react-dom';
import { PixelMosaic, type MosaicController } from '@/components/shared/mosaic/PixelMosaic';
import { STORY } from '@/data/storyScript';
import { HeroContent } from './HeroContent';
import { HERO_CELL, HERO_FOCUS, useHeroResolve } from './useHeroResolve';

const scene = STORY[0];
// Wide ellipse behind the type on desktop, tall one on phones; clear painting everywhere else.
const textScrim =
  'bg-[radial-gradient(ellipse_95%_48%_at_50%_50%,color-mix(in_srgb,var(--background)_82%,transparent)_0%,color-mix(in_srgb,var(--background)_55%,transparent)_55%,transparent_100%)] md:bg-[radial-gradient(ellipse_62%_55%_at_50%_50%,color-mix(in_srgb,var(--background)_88%,transparent)_0%,color-mix(in_srgb,var(--background)_58%,transparent)_55%,transparent_100%)]';

/**
 * Hero plus the pinned Resolve set-piece on ONE canvas: the page opens on a coarse mosaic of the
 * painting, then scroll brings it into focus and Nor speaks. Reduced motion and no-JS get the
 * hero over a fine mosaic (or the plain image) with Nor's lines as a caption.
 */
export const Hero = () => {
  preload(scene.src, { as: 'image' });
  const stageRef = useRef<HTMLElement>(null);
  const ctl = useRef<MosaicController | null>(null);
  useHeroResolve(stageRef, ctl);

  return (
    <section
      ref={stageRef}
      aria-label="Hero"
      className="hero-section relative isolate flex h-svh min-h-[660px] items-center overflow-hidden bg-[var(--background)]"
    >
      <PixelMosaic
        src={scene.src}
        alt={scene.alt}
        cell={HERO_CELL.desktop}
        mobileCell={HERO_CELL.mobile}
        reducedCell={4}
        focus={HERO_FOCUS.desktop}
        mobileFocus={HERO_FOCUS.mobile}
        emerge
        lens={{ radius: 210, cell: 1 }}
        lensRest={{ x: 0.355, y: 0.37 }}
        controllerRef={ctl}
      />

      <div data-hero-scrim className={`pointer-events-none absolute inset-0 ${textScrim}`} />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[var(--background)] to-transparent" />
      <div data-lines-scrim className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--background)] to-transparent" />

      <HeroContent />

      <div className="pointer-events-none absolute inset-x-0 bottom-[11vh] z-10 flex justify-center px-6">
        <div className="max-w-2xl text-balance text-center">
          {scene.lines.map((line, i) => (
            <p
              key={line}
              data-nor-line={i}
              className="text-lg leading-snug tracking-[-0.005em] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.85)] sm:text-2xl md:text-[28px] lg:text-[32px]"
            >
              {i === 1 ? <span className="text-[var(--accent-text)]">{line}</span> : line}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
};
