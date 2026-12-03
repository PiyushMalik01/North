'use client';

import { Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { FlareEvent } from '@/data/platform/flare';
import { Chip } from '@/components/app/ui/Chip';
import { KindPill, SpotsBar } from './FlareAtoms';

interface FlareCardProps {
  ev: FlareEvent;
  isReg: boolean;
  onToggle: (id: string) => void;
}

/** One event. Kind, when, who runs it, what it is, and whether you can get in. */
export function FlareCard({ ev, isReg, onToggle }: FlareCardProps) {
  const isFull = ev.spotsLeft === 0;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex h-full flex-col gap-3 rounded-[22px] p-[18px]"
      style={{
        background: 'var(--panel)',
        border: `1px solid ${isReg ? 'var(--active)' : 'var(--line)'}`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <KindPill kind={ev.kind} />
        <span className="text-[11.5px] font-bold tabular-nums text-[var(--ink-2)]">{ev.date}</span>
      </div>

      <div>
        <h3 className="text-[16px] font-bold leading-tight text-[var(--ink)]">{ev.title}</h3>
        <p className="mt-0.5 text-[11.5px] font-semibold text-[var(--ink-3)]">Run by {ev.host}</p>
      </div>

      <p className="flex-1 text-[12.5px] leading-[1.55] text-[var(--ink-2)]">{ev.blurb}</p>

      <div className="flex flex-wrap gap-1.5">
        {ev.tags.map((tag) => (
          <Chip key={tag}>{tag}</Chip>
        ))}
      </div>

      <SpotsBar spots={ev.spots} spotsLeft={ev.spotsLeft} />

      <button
        type="button"
        disabled={isFull && !isReg}
        onClick={() => !isFull && onToggle(ev.id)}
        className={cn(
          'w-full rounded-full py-2.5 text-[12.5px] font-bold transition-transform',
          isFull && !isReg ? 'cursor-not-allowed' : 'hover:scale-[1.02]',
        )}
        style={
          isReg
            ? { background: 'var(--panel-2)', color: 'var(--ink)' }
            : isFull
              ? { background: 'var(--panel-2)', color: 'var(--ink-3)' }
              : { background: 'var(--active)', color: 'var(--active-fg)' }
        }
      >
        {isReg ? (
          <span className="flex items-center justify-center gap-1.5">
            <Check size={13} strokeWidth={2.6} /> You are in - tap to cancel
          </span>
        ) : isFull ? (
          'No places left'
        ) : (
          'Register'
        )}
      </button>
    </motion.article>
  );
}
