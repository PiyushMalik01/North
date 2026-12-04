'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/gsap';

interface StaggerRevealOptions {
  childSelector?: string;
  from?: gsap.TweenVars;
  to?: gsap.TweenVars;
  stagger?: number;
  duration?: number;
  start?: string;
}

export function useStaggerReveal<T extends HTMLElement>(options: StaggerRevealOptions = {}) {
  const ref = useRef<T>(null);
  // Read once on mount: callers pass fresh object literals, which must not replay the reveal.
  const initial = useRef(options);

  useEffect(() => {
    const opts = initial.current;
    const container = ref.current;
    if (!container) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const children = container.querySelectorAll(opts.childSelector ?? ':scope > *');
      gsap.set(children, { opacity: 1, y: 0, scale: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      const children = gsap.utils.toArray(
        container.querySelectorAll(opts.childSelector ?? ':scope > *')
      );

      gsap.fromTo(
        children,
        { opacity: 0, y: 40, ...opts.from },
        {
          opacity: 1,
          y: 0,
          ...opts.to,
          duration: opts.duration ?? 0.6,
          stagger: opts.stagger ?? 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: container,
            start: opts.start ?? 'top 80%',
            toggleActions: 'play none none none',
          },
        }
      );
    });

    return () => ctx.revert();
  }, []);

  return ref;
}
