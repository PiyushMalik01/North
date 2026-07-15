'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { POP, type PopHue } from '../nav';
import { springIndicator, easeOut } from '../motion';

export interface ActivityBar {
  label: string;
  value: number;
}

interface ActivityChartProps {
  bars: ActivityBar[];
  hue?: PopHue;
  /** Formats the readout for the selected bar. */
  format?: (value: number) => string;
  unit?: string;
  className?: string;
}

/**
 * A compact activity bar chart: bars grow in on mount, clicking one springs a
 * capsule to it and updates the readout. Ported from the education activity
 * card, single-hue and driven by real values.
 */
export function ActivityChart({
  bars,
  hue = 'gold',
  format = (v) => String(v),
  unit,
  className,
}: ActivityChartProps) {
  const [selected, setSelected] = useState(bars.length - 1);
  const reduce = useReducedMotion();
  const pop = POP[hue];
  const max = Math.max(1, ...bars.map((b) => b.value));

  return (
    <div className={className}>
      <div className="flex items-baseline gap-2">
        <motion.span
          key={selected}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="font-[family-name:var(--font-oswald)] text-2xl font-bold tracking-tight text-[var(--text-primary)]"
        >
          {format(bars[selected]?.value ?? 0)}
        </motion.span>
        {unit && <span className="text-[12px] font-medium text-[var(--text-muted)]">{unit}</span>}
      </div>

      <div className="mt-3 flex items-end justify-between gap-1.5" style={{ height: 92 }}>
        {bars.map((bar, i) => {
          const active = selected === i;
          const h = 16 + (bar.value / max) * 60;
          return (
            <button
              key={bar.label + i}
              onClick={() => setSelected(i)}
              aria-pressed={active}
              className="group relative flex flex-1 flex-col items-center justify-end"
              style={{ height: '100%' }}
            >
              {active && (
                <motion.span
                  layoutId="activity-capsule"
                  className="absolute inset-x-0 bottom-0 -z-0 rounded-full border"
                  style={{ height: h + 26, background: pop.soft, borderColor: pop.color }}
                  transition={springIndicator}
                />
              )}
              <motion.span
                className="relative z-[1] w-[62%] rounded-full"
                style={{ background: active ? pop.color : 'var(--surface-3)' }}
                initial={reduce ? false : { height: 0 }}
                animate={{ height: h }}
                transition={{ duration: 0.45, delay: i * 0.04, ease: easeOut }}
              />
              <span
                className="relative z-[1] mt-2 text-[10px] font-medium"
                style={{ color: active ? pop.color : 'var(--text-muted)' }}
              >
                {bar.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
