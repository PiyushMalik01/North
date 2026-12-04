'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Chip } from '@/components/app/ui/Chip';
import { INK, PASTEL } from '@/components/app/ui/palette';
import type { DriftItem } from '@/lib/drift/feed';
import { timeAgo } from '@/lib/huddle/time';
import { cn } from '@/lib/utils';
import { Bookmark, BookmarkCheck } from 'lucide-react';
import { KIND_META } from './kinds';

/** One signal: its kind, source and age, a link to the thing itself, and a bookmark. */
export function SignalCard({
  signal,
  isSaved,
  onToggle,
}: {
  signal: DriftItem;
  isSaved: boolean;
  onToggle: (id: string) => void;
}) {
  const meta = KIND_META[signal.kind];
  const Icon = meta.icon;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="flex flex-col rounded-[22px] p-[18px]"
      style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
    >
      <div className="flex items-start gap-3">
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px]"
          style={{ background: PASTEL[meta.hue].fill, color: INK }}
          title={meta.why}
        >
          <Icon size={16} strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold text-[var(--ink-3)]">
            <span style={{ color: 'var(--ink-2)' }}>{meta.label}</span>
            <span>·</span>
            <span>{signal.source}</span>
            <span>·</span>
            <span>
              {signal.startsAt
                ? `Starts ${new Date(signal.startsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                : timeAgo(signal.at)}
            </span>
          </p>
          <h3 className="mt-1 text-[15px] font-bold leading-snug text-[var(--ink)]">
            <Link href={signal.href} className="hover:underline focus-visible:underline">
              {signal.title}
            </Link>
          </h3>
        </div>
        <button
          type="button"
          aria-label={isSaved ? 'Remove from your shelf' : 'Save to your shelf'}
          title={isSaved ? 'Remove from your shelf' : 'Save to your shelf'}
          onClick={() => onToggle(signal.id)}
          className={cn(
            'shrink-0 rounded-full p-2 transition-colors',
            isSaved ? '' : 'hover:bg-[var(--panel-2)]'
          )}
          style={{
            background: isSaved ? 'var(--active)' : 'transparent',
            color: isSaved ? 'var(--active-fg)' : 'var(--ink-3)',
          }}
        >
          {isSaved ? (
            <BookmarkCheck size={15} strokeWidth={2.2} />
          ) : (
            <Bookmark size={15} strokeWidth={2.2} />
          )}
        </button>
      </div>

      <p className="mt-2.5 text-[13px] leading-[1.55] text-[var(--ink-2)]">{signal.body}</p>

      <div className="mt-3.5 flex flex-wrap gap-1.5">
        {signal.tags.map((tag) => (
          <Chip key={tag}>{tag}</Chip>
        ))}
      </div>
    </motion.article>
  );
}
