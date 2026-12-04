'use client';

import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import { cn } from '@/lib/utils';
import { loadImage, type Pt } from './mosaicMath';
import { createRegionPainter, type RegionPainter, type RegionRect, type RegionState } from './regionEngine';

interface RegionMosaicProps {
  src: string;
  /** Shown to no-JS visitors, who get the plain painting. */
  alt: string;
  regions: RegionRect[];
  focus: Pt;
  mobileFocus?: Pt;
  origin: Pt;
  /** Where the painter's state starts; the owner tweens it afterwards. */
  initial: RegionState;
  painterRef: MutableRefObject<RegionPainter | null>;
  /** Called once the painting is drawn, with whether the screen is a phone. */
  onReady?: (env: { mobile: boolean; reduced: boolean }) => void;
  className?: string;
}

/** Hex "#RRGGBB" (as a CSS token) to its channels. */
function channels(hex: string, fallback: [number, number, number]): [number, number, number] {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : fallback;
}

/** One canvas whose regions each have their own cell size and fill. Motion is driven from outside. */
export function RegionMosaic({
  src, alt, regions, focus, mobileFocus, origin, initial, painterRef, onReady, className,
}: RegionMosaicProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const initialRef = useRef(initial);
  const readyRef = useRef(onReady);
  const regionsRef = useRef(regions);
  readyRef.current = onReady;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    loadImage(src)
      .then((img) => {
        if (cancelled || !img.naturalWidth) return;
        const gold = channels(getComputedStyle(canvas).getPropertyValue('--c-yellow'), [246, 216, 105]);
        const paper = channels(getComputedStyle(canvas).getPropertyValue('--panel-2'), [244, 237, 230]);
        const painter = createRegionPainter(
          canvas,
          img,
          { mobile, regions: regionsRef.current, focus: mobile && mobileFocus ? mobileFocus : focus, origin, paper, gold },
          initialRef.current,
        );
        painterRef.current = painter;
        io = new IntersectionObserver(([e]) => painter.setActive(e.isIntersecting), { rootMargin: '80px' });
        io.observe(canvas);
        ro = new ResizeObserver(() => painter.resize());
        ro.observe(canvas);
        setReady(true);
        readyRef.current?.({ mobile, reduced });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      io?.disconnect();
      ro?.disconnect();
      painterRef.current?.destroy();
      painterRef.current = null;
      setReady(false);
    };
    // The painting is fixed per mount; live changes go through painterRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  return (
    <>
      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      </noscript>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn('absolute inset-0 h-full w-full transition-opacity duration-700', ready ? 'opacity-100' : 'opacity-0', className)}
      />
    </>
  );
}
