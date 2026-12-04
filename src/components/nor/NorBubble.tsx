import { memo } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Markdown } from '@/components/shared/Markdown';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

// A blinking caret after the last block while the reply is still arriving.
const CARET =
  "[&>div>:last-child]:after:ml-1 [&>div>:last-child]:after:inline-block [&>div>:last-child]:after:h-3.5 [&>div>:last-child]:after:w-0.5 [&>div>:last-child]:after:align-middle [&>div>:last-child]:after:bg-[var(--text-muted)] [&>div>:last-child]:after:content-[''] [&>div>:last-child]:after:animate-[norBlink_1.1s_infinite_ease-in-out] motion-reduce:[&>div>:last-child]:after:animate-none";

function Typing() {
  return (
    <span className="inline-flex gap-1 py-1" role="status" aria-label="Nor is typing">
      {['', '[animation-delay:0.16s]', '[animation-delay:0.32s]'].map((delay, i) => (
        <span
          key={i}
          className={cn('h-1.5 w-1.5 animate-[norBlink_1.1s_infinite_ease-in-out] rounded-full bg-[var(--text-muted)] motion-reduce:animate-none', delay)}
        />
      ))}
    </span>
  );
}

/** One turn. Assistant text is Markdown; the learner's own text is shown as typed. */
export const NorBubble = memo(function NorBubble({ message, live }: { message: ChatMessage; live: boolean }) {
  const mine = message.role === 'user';
  return (
    <motion.li
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn('flex', mine ? 'justify-end' : 'justify-start')}
    >
      <div
        className={cn(
          'min-w-0 max-w-[86%] rounded-[14px] px-3 py-2 text-[13.5px] leading-[1.55]',
          mine
            ? 'whitespace-pre-wrap break-words bg-[var(--accent)] text-[var(--accent-fg)]'
            : 'bg-[var(--surface-2)] text-[var(--text-primary)]'
        )}
      >
        {mine ? (
          message.content
        ) : message.content ? (
          <Markdown
            className={cn(
              'text-[13.5px] leading-[1.55] text-[var(--text-primary)]',
              '[&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&_h2]:text-[15px] [&_h3]:text-[14px] [&_pre]:p-3 [&_pre]:text-[12px]',
              live && CARET
            )}
          >
            {message.content}
          </Markdown>
        ) : (
          <Typing />
        )}
      </div>
    </motion.li>
  );
});
