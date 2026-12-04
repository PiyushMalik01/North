'use client';

import { useEffect, type RefObject } from 'react';
import { gsap } from '@/lib/gsap';
import type { MosaicController } from '@/components/shared/mosaic/PixelMosaic';
import { clamp, lerp } from '@/components/shared/mosaic/mosaicMath';

/** Hero cell sizes; the scrub starts here so hero and resolve are one continuous picture. */
export const HERO_CELL = { desktop: 22, mobile: 14 };
export const HERO_FOCUS = { desktop: { x: 0.5, y: 0.5 }, mobile: { x: 0.45, y: 0.5 } };
const MQ_DESKTOP = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
const MQ_MOBILE = '(max-width: 767px) and (prefers-reduced-motion: no-preference)';

/**
 * Hero intro plus the pinned "Resolve" scrub: scroll drives cell size 22 -> 1 (log scale, so
 * every step reads as equal) while the camera pushes in on the penguin; Nor's lines arrive
 * once the painting is nearly sharp. Everything is a pure function of scroll position, so
 * fast back-and-forth scrolling and resizes cannot leave it in a stale state.
 */
export function useHeroResolve(stage: RefObject<HTMLElement | null>, ctl: RefObject<MosaicController | null>) {
  useEffect(() => {
    const root = stage.current;
    if (!root) return;
    const mm = gsap.matchMedia();
    mm.add({ desk: MQ_DESKTOP, mob: MQ_MOBILE }, (ctx) => {
      const mobile = !!ctx.conditions?.mob;
      const q = gsap.utils.selector(root);
      const c0 = mobile ? HERO_CELL.mobile : HERO_CELL.desktop;
      const f0 = mobile ? HERO_FOCUS.mobile : HERO_FOCUS.desktop;
      const cellEase = gsap.parseEase('power3.inOut');
      const camEase = gsap.parseEase('power2.inOut');

      // Entrance: after the gold pixel has split and the mosaic is flooding in.
      gsap.fromTo(q('[data-hero-in]'), { autoAlpha: 0, y: 22 },
        { autoAlpha: 1, y: 0, duration: 0.85, stagger: 0.09, ease: 'power3.out', delay: mobile ? 1.1 : 1.4 });
      gsap.fromTo(q('[data-hero-underline]'), { scaleX: 0 },
        { scaleX: 1, duration: 0.6, ease: 'power3.out', delay: mobile ? 1.9 : 2.2 });

      const proxy = { p: 0 };
      const apply = () => {
        const p = proxy.p;
        const r = cellEase(clamp((p - 0.05) / 0.78, 0, 1));
        const cam = camEase(p);
        ctl.current?.set({
          cell: c0 ** (1 - r),
          zoom: 1 + (mobile ? 0.25 : 0.4) * cam,
          fx: lerp(f0.x, 0.52, cam),
          fy: lerp(f0.y, 0.56, cam),
          lens: p < 0.012,
        });
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * (mobile ? 1.8 : 2.8))}`,
          pin: true,
          scrub: mobile ? 0.5 : 0.9,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      tl.to(proxy, { p: 1, duration: 1, ease: 'none', onUpdate: apply }, 0)
        .to(q('[data-hero-content]'), { autoAlpha: 0, y: -44, duration: 0.11, ease: 'power2.in' }, 0.01)
        .to(q('[data-hero-scrim]'), { autoAlpha: 0, duration: 0.5, ease: 'none' }, 0.02)
        .fromTo(q('[data-lines-scrim]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.25, ease: 'none' }, 0.38)
        .fromTo(q('[data-nor-line="0"]'), { autoAlpha: 0, y: 20, filter: 'blur(10px)' },
          { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.1, ease: 'power2.out' }, 0.55)
        .fromTo(q('[data-nor-line="1"]'), { autoAlpha: 0, y: 20, filter: 'blur(10px)' },
          { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 0.1, ease: 'power2.out' }, 0.7);
      apply();
    }, root);
    return () => mm.revert();
  }, [stage, ctl]);
}
