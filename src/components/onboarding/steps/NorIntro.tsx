'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { NorSkip } from './NorSkip';

const INTRO_LINES = [
  "hey - i'm nor.",
  "your guide here. i'll help you figure out where to start, keep you moving, and i'm around whenever you're stuck.",
  'i already caught a vibe from your answers. let me make it official.',
];

interface NorIntroProps {
  onContinue: () => void;
  onSkip: () => void;
  saving: boolean;
  error: string | null;
}

export function NorIntro({ onContinue, onSkip, saving, error }: NorIntroProps) {
  return (
    <div
      className="w-full max-w-md mx-auto h-full flex flex-col items-center justify-center text-center px-8 cursor-pointer"
      onClick={onContinue}
    >
        <motion.span
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="font-[family-name:var(--font-oswald)] text-5xl font-semibold tracking-wide text-[var(--text-primary)] mb-6"
        >
          nor
        </motion.span>
        <div className="space-y-3 max-w-sm">
          {INTRO_LINES.map((line, i) => (
            <motion.p
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.75, duration: 0.5 }}
              className={cn(
                'text-[15px] leading-relaxed',
                i === 0 ? 'text-[var(--text-primary)]' : 'text-[var(--text-secondary)]',
              )}
            >
              {line}
            </motion.p>
          ))}
        </div>
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.6, duration: 0.5 }}
          className="text-[11px] text-[var(--text-muted)] mt-8"
        >
          tap to continue
        </motion.span>
      <NorSkip onSkip={onSkip} saving={saving} error={error} className="mt-4 items-center" />
    </div>
  );
}
