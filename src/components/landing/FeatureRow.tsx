'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { PixelMosaic, type MosaicController } from '@/components/shared/mosaic/PixelMosaic';
import type { Pt } from '@/components/shared/mosaic/mosaicMath';

export interface FeaturePainting {
  src: string;
  alt: string;
  focus: Pt;
  zoom: number;
}

const COARSE = 28;
const REST = 5;

/**
 * A full-bleed band of the painting that resolves from big pixels as it enters view, and
 * goes sharp while any feature set on it is hovered or focused. Reduced motion shows REST.
 */
export function FeatureRow({ art, children }: { art: FeaturePainting; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const ctl = useRef<MosaicController | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const level = { v: COARSE };
    let entered = false;
    const to = (v: number, duration: number) =>
      gsap.to(level, {
        v, duration, ease: 'power2.out', overwrite: true,
        onUpdate: () => ctl.current?.set({ cell: level.v }),
      });
    const st = ScrollTrigger.create({
      trigger: el, start: 'top 80%', once: true,
      onEnter: () => { entered = true; to(REST, 1.8); },
    });
    const focus = () => entered && to(1, 0.6);
    const rest = () => entered && to(REST, 0.8);
    el.addEventListener('pointerenter', focus);
    el.addEventListener('pointerleave', rest);
    el.addEventListener('focusin', focus);
    el.addEventListener('focusout', rest);
    return () => {
      st.kill();
      gsap.killTweensOf(level);
      el.removeEventListener('pointerenter', focus);
      el.removeEventListener('pointerleave', rest);
      el.removeEventListener('focusin', focus);
      el.removeEventListener('focusout', rest);
    };
  }, []);

  return (
    <div ref={wrap} className="scene-dark relative isolate overflow-hidden bg-[var(--background)]">
      <PixelMosaic
        src={art.src}
        alt={art.alt}
        cell={COARSE}
        mobileCell={20}
        reducedCell={REST}
        minCell={3}
        focus={art.focus}
        zoom={art.zoom}
        controllerRef={ctl}
      />
      <div className="pointer-events-none absolute inset-0 bg-[var(--background)]/38" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[var(--background)] to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--background)] to-transparent" />
      <div className="relative z-10 mx-auto grid max-w-[1280px] gap-14 px-6 py-20 md:px-12 lg:grid-cols-2 lg:gap-24 lg:py-32">
        {children}
      </div>
    </div>
  );
}
