'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { cn } from '@/lib/utils';
import { createMosaic, type MosaicEngine } from './mosaicEngine';
import { loadImage, type MosaicState, type Pt } from './mosaicMath';

export type { MosaicState };

/** Imperative handle for scroll scrubbing: drive cell size and camera without re-rendering. */
export interface MosaicController {
  set: (p: Partial<MosaicState>) => void;
}

interface PixelMosaicProps {
  src: string;
  /** Shown to no-JS visitors, who get the plain painting. */
  alt: string;
  /** Cell size in CSS px. */
  cell: number;
  mobileCell?: number;
  /** Cell size when reduced motion is on (the final state). */
  reducedCell?: number;
  /** Mobile floor for block size. */
  minCell?: number;
  zoom?: number;
  focus?: Pt;
  mobileFocus?: Pt;
  /** Radial emerge on mount, with the gold pixel star first. */
  emerge?: boolean;
  lens?: { radius: number; cell: number };
  lensRest?: Pt;
  grain?: number;
  split?: { at: number; cell: number };
  controllerRef?: RefObject<MosaicController | null>;
  className?: string;
}

const CENTER: Pt = { x: 0.5, y: 0.5 };

export function PixelMosaic({
  src, alt, cell, mobileCell, reducedCell, minCell = 3, zoom = 1, focus = CENTER, mobileFocus,
  emerge, lens, lensRest, grain, split, controllerRef, className,
}: PixelMosaicProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<MosaicEngine | null>(null);
  const [env, setEnv] = useState<{ mobile: boolean; reduced: boolean } | null>(null);
  const [ready, setReady] = useState(false);

  const mobile = env?.mobile ?? false;
  const reduced = env?.reduced ?? false;
  const f = mobile && mobileFocus ? mobileFocus : focus;
  const cellNow = reduced ? (reducedCell ?? cell) : mobile ? (mobileCell ?? cell) : cell;
  const stateRef = useRef<MosaicState>({ cell: cellNow, zoom, fx: f.x, fy: f.y, lens: true });

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const read = () => setEnv({ mobile: mq.matches, reduced: rm.matches });
    read();
    mq.addEventListener('change', read);
    rm.addEventListener('change', read);
    return () => {
      mq.removeEventListener('change', read);
      rm.removeEventListener('change', read);
    };
  }, []);

  // Props drive the state; a controller may overwrite it between prop changes.
  useEffect(() => {
    const next = { cell: cellNow, zoom, fx: f.x, fy: f.y };
    Object.assign(stateRef.current, next);
    engineRef.current?.set(next);
  }, [cellNow, zoom, f.x, f.y]);

  useEffect(() => {
    if (!controllerRef) return;
    controllerRef.current = {
      set: (p) => {
        Object.assign(stateRef.current, p);
        engineRef.current?.set(p);
      },
    };
    return () => {
      controllerRef.current = null;
    };
  }, [controllerRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !env) return;
    let cancelled = false;
    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;
    loadImage(src)
      .then((img) => {
        if (cancelled || !img.naturalWidth) return;
        const star = emerge
          ? getComputedStyle(canvas).getPropertyValue('--accent').trim() || undefined
          : undefined;
        const engine = createMosaic(canvas, img, {
          mobile: env.mobile,
          reduced: env.reduced,
          state: stateRef.current,
          minCell,
          lens: lens ?? null,
          lensRest,
          emerge: emerge ? { ms: env.mobile ? 2000 : 2400, star } : null,
          grain,
          split: split ?? null,
        });
        engineRef.current = engine;
        io = new IntersectionObserver(([e]) => engine.setActive(e.isIntersecting), { rootMargin: '120px' });
        io.observe(canvas);
        ro = new ResizeObserver(() => engine.resize());
        ro.observe(canvas);
        setReady(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      io?.disconnect();
      ro?.disconnect();
      engineRef.current?.destroy();
      engineRef.current = null;
      setReady(false);
    };
    // Engine options are fixed per mount; live changes go through stateRef.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, env]);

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
