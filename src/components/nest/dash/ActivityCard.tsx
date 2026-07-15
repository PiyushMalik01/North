'use client';

import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronDown, Flame } from 'lucide-react';
import { INK } from './palette';

/**
 * The activity card, cloned from the education dashboard: a Year/Month dropdown
 * swaps datasets, the hours readout animates, and clicking a segmented bar
 * springs the dark capsule to it. Recolored to North's pop pastels; tracks
 * learning hours.
 */

const SEG = {
  salmon: '#F5C6BC',
  peach: '#FADFC1',
  lavender: '#CFCBFF',
  mint: '#9FE3C4',
  blue: '#AFC0DE',
} as const;

type Bar = { label: string; segs: [keyof typeof SEG, number][] };

const DATASETS: Record<'Year' | 'Month', Bar[]> = {
  Year: [
    { label: 'Jan', segs: [['salmon', 15], ['peach', 8], ['lavender', 28], ['mint', 10]] },
    { label: 'Mar', segs: [['peach', 11], ['salmon', 7], ['mint', 18], ['lavender', 8]] },
    { label: 'Aug', segs: [['salmon', 10], ['peach', 13], ['mint', 21]] },
    { label: 'Sep', segs: [['mint', 13], ['salmon', 8], ['lavender', 24], ['peach', 18]] },
    { label: 'Oct', segs: [['peach', 8], ['lavender', 14], ['salmon', 7], ['peach', 15]] },
    { label: 'Nov', segs: [['mint', 8], ['salmon', 11], ['lavender', 17]] },
    { label: 'Dec', segs: [['peach', 17], ['salmon', 8], ['lavender', 20], ['blue', 6], ['mint', 32]] },
  ],
  Month: [
    { label: 'Mon', segs: [['lavender', 14], ['mint', 10]] },
    { label: 'Tue', segs: [['salmon', 9], ['peach', 12], ['mint', 14]] },
    { label: 'Wed', segs: [['peach', 7], ['lavender', 12]] },
    { label: 'Thu', segs: [['mint', 11], ['salmon', 9], ['lavender', 16]] },
    { label: 'Fri', segs: [['peach', 12], ['salmon', 7], ['mint', 20]] },
    { label: 'Sat', segs: [['lavender', 18], ['blue', 8], ['mint', 24]] },
    { label: 'Sun', segs: [['salmon', 10], ['peach', 14], ['lavender', 22], ['mint', 16]] },
  ],
};

const barHours = (bar: Bar) => (bar.segs.reduce((s, [, h]) => s + h, 0) / 24).toFixed(1);

export function ActivityCard() {
  const [range, setRange] = useState<'Year' | 'Month'>('Year');
  const [selected, setSelected] = useState(6);
  const [menuOpen, setMenuOpen] = useState(false);
  const reduce = useReducedMotion();

  const bars = DATASETS[range];
  const hours = barHours(bars[selected]);

  return (
    <div className="rounded-[20px] p-[18px]" style={{ background: 'var(--panel)' }}>
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-[var(--ink-2)]">Activity</span>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            className="flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--panel-2)]"
            style={{ border: '1px solid var(--line)' }}
          >
            {range}
            <ChevronDown size={12} strokeWidth={2.2} className={menuOpen ? 'rotate-180 transition-transform' : 'transition-transform'} />
          </button>
          <AnimatePresence>
            {menuOpen && (
              <motion.div
                className="absolute right-0 top-9 z-10 w-[110px] overflow-hidden rounded-[14px] p-1"
                style={{ background: 'var(--panel)', boxShadow: '0 12px 30px -10px rgba(27,25,23,0.25)', border: '1px solid var(--line)' }}
                initial={reduce ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {(['Year', 'Month'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => { setRange(r); setSelected(6); setMenuOpen(false); }}
                    className="block w-full rounded-[10px] px-2.5 py-1.5 text-left text-[12px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--panel-2)]"
                    style={range === r ? { background: 'var(--panel-2)' } : undefined}
                  >
                    {r}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2.5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={hours}
            className="text-[24px] font-extrabold"
            style={{ color: 'var(--ink)' }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? undefined : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {hours}h
          </motion.span>
        </AnimatePresence>
        <span className="flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold" style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}>
          <Flame size={13} fill="#F2A93B" strokeWidth={0} />
          Great streak
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between">
        {bars.map((bar, i) => (
          <BarCol key={`${range}-${bar.label}`} bar={bar} selected={selected === i} onSelect={() => setSelected(i)} reduce={!!reduce} />
        ))}
      </div>
    </div>
  );
}

function BarCol({ bar, selected, onSelect, reduce }: { bar: Bar; selected: boolean; onSelect: () => void; reduce: boolean }) {
  const column = (
    <div className="flex w-[24px] flex-col overflow-hidden rounded-full">
      {bar.segs.map(([color, h], i) => (
        <motion.span
          key={i}
          initial={reduce ? false : { height: 0 }}
          animate={{ height: h }}
          transition={{ duration: 0.45, delay: i * 0.05, ease: [0.21, 0.6, 0.35, 1] }}
          style={{ background: SEG[color] }}
        />
      ))}
    </div>
  );

  return (
    <button onClick={onSelect} aria-pressed={selected} className="relative flex flex-col items-center">
      {selected ? (
        <motion.div
          layoutId="activity-capsule"
          className="flex flex-col items-center rounded-full p-1"
          style={{ border: `1.5px solid ${INK}` }}
          transition={{ type: 'spring', stiffness: 450, damping: 36 }}
        >
          {column}
          <span className="mt-1.5 flex h-[18px] w-[28px] items-center justify-center rounded-full text-[9px] font-semibold text-white" style={{ background: INK }}>
            {bar.label.slice(0, 3)}
          </span>
        </motion.div>
      ) : (
        <div className="flex flex-col items-center pb-1.5">
          {column}
          <span className="mt-2.5 text-[10px] font-medium text-[var(--ink-3)]">{bar.label.slice(0, 3)}</span>
        </div>
      )}
    </button>
  );
}
