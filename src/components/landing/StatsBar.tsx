'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { useInView } from 'framer-motion';

function AnimatedValue({ value, suffix = '' }: { value: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [display, setDisplay] = useState('0');

  const numericMatch = value.match(/^[~≈]?(\d+)/);
  const prefix = value.match(/^[~≈]/)?.[0] || '';
  const target = numericMatch ? parseInt(numericMatch[1], 10) : 0;
  const rest = numericMatch ? value.slice((prefix + numericMatch[1]).length) : value;

  useEffect(() => {
    if (!inView || !target) {
      return;
    }

    let frame: number;
    const duration = 1200;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(String(Math.round(target * eased)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [inView, target, value]);

  if (!target) return <>{value}</>;

  return (
    <span ref={ref}>
      {prefix}{display}{rest}{suffix}
    </span>
  );
}

const stats = [
  { value: '~50', suffix: '%', label: 'Graduate employability in India' },
  { value: '60', suffix: '–80%', label: 'Companies hiring by skills now' },
  { value: '3', suffix: '–5 yr', label: 'Curriculum lag vs industry' },
  { value: '52', suffix: 'K+', label: 'Underserved colleges' },
];

export const StatsBar = () => {
  return (
    <section className="py-16 lg:py-28">
      <div className="max-w-[1280px] mx-auto px-6 md:px-12 grid grid-cols-2 lg:grid-cols-4 gap-y-12 lg:gap-y-0">
        {stats.map((s) => (
          <div key={s.label} className="px-2 text-center lg:border-l lg:border-[var(--border-hover)] lg:first:border-l-0">
            <p className={cn(
              'text-[clamp(2.75rem,5vw+0.5rem,5.5rem)] font-bold leading-none text-[var(--text-primary)]',
              'tracking-[-0.04em] tabular-nums'
            )}>
              <AnimatedValue value={s.value} suffix={s.suffix} />
            </p>
            <p className="mt-3 text-sm text-[var(--text-secondary)] lg:text-base">
              {s.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};
