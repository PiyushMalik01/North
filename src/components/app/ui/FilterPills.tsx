'use client';

import { motion } from 'framer-motion';
import { POP, type PopHue } from '../nav';
import { springIndicator } from '../motion';

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterPillsProps {
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  /** Hue of the active pill. */
  hue?: PopHue;
  /** Unique id so multiple pill rows don't share one spring indicator. */
  layoutId?: string;
  className?: string;
}

/**
 * A row of filter pills with a spring indicator that glides to the active one.
 * Ported from the education dashboard's category filter, tinted to a pop hue.
 */
export function FilterPills({
  options,
  value,
  onChange,
  hue = 'gold',
  layoutId = 'filter-pill',
  className,
}: FilterPillsProps) {
  const pop = POP[hue];
  return (
    <div className={`no-scrollbar flex items-center gap-1.5 overflow-x-auto ${className ?? ''}`}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            aria-pressed={active}
            className="relative shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors"
            style={{ color: active ? pop.color : 'var(--text-secondary)' }}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 -z-0 rounded-full border"
                style={{ background: pop.soft, borderColor: pop.color }}
                transition={springIndicator}
              />
            )}
            <span className="relative z-[1]">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
