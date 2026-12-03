import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/** The quick replies nor offers after a turn. */
export function NorChips({ chips, onPick }: { chips: string[]; onPick: (text: string) => void }) {
  return (
        <AnimatePresence>
          {chips.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="self-start flex flex-wrap gap-2 mt-0.5"
            >
              {chips.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onPick(c)}
                  className={cn(
                    'px-3.5 py-2 rounded-full text-[13px] cursor-pointer',
                    'bg-[var(--surface-2)] border border-[var(--border-color)] text-[var(--text-secondary)]',
                    'hover:border-[var(--accent)] hover:text-[var(--text-primary)] hover:-translate-y-px transition-all duration-150',
                  )}
                >
                  {c}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
  );
}
