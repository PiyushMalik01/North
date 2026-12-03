'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ChevronLeft, Compass, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { hasSkipChallenge } from '@/data/skip-challenges';
import type { NodeState, SkillNodeDetail } from '@/lib/skills/types';

interface SkillHeroProps {
  node: SkillNodeDetail;
  /** True once the signed-in learner's own state has loaded. */
  personal: boolean;
  starting: boolean;
  onStart: () => void;
}

const difficultyLabel = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
} as const;

export function SkillHero({ node, personal, starting, onStart }: SkillHeroProps) {
  const progress = node.lessonsTotal ? Math.round((node.lessonsDone / node.lessonsTotal) * 100) : 0;
  const showProgress = personal && node.state === 'in-progress';

  return (
    <motion.section
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="relative"
    >
      <Link
        href="/skills"
        className={cn(
          '-ml-1 mb-5 inline-flex items-center gap-1.5',
          'text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
          'transition-colors duration-150'
        )}
      >
        <ChevronLeft size={14} strokeWidth={2} />
        Skill tree{node.branch ? ` / ${node.branch.name}` : ''}
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-6">
        <div className="min-w-0 max-w-[44ch] flex-1">
          <h1 className="text-[2rem] font-semibold leading-[1.05] tracking-[-0.025em] text-[var(--text-primary)] lg:text-[2.5rem]">
            {node.name}
          </h1>

          <div className="mt-5 flex items-start gap-3">
            <span className="mt-2 h-px w-6 shrink-0 bg-[var(--accent)] opacity-80" />
            <p className="text-[15px] italic leading-relaxed text-[var(--text-secondary)]">
              {node.whyNow ?? node.description}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {personal && node.state === 'open' && (
            <button
              type="button"
              onClick={onStart}
              disabled={starting}
              className={cn(
                'inline-flex h-9 items-center gap-2 rounded-lg px-3.5 text-xs font-medium',
                'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]',
                'transition-colors duration-150 active:translate-y-px disabled:opacity-60'
              )}
            >
              <Play size={12} strokeWidth={2.5} />
              {starting ? 'Starting' : 'Start this skill'}
            </button>
          )}
          {node.state !== 'done' && hasSkipChallenge(node.slug) && (
            <Link
              href={`/diagnostic#${node.slug}`}
              className={cn(
                'group inline-flex h-9 items-center gap-2 rounded-lg px-3.5',
                'text-xs font-medium',
                'border border-[var(--border-color)] text-[var(--text-secondary)]',
                'hover:border-[var(--border-hover)] hover:text-[var(--text-primary)]',
                'transition-colors duration-150'
              )}
            >
              <Compass size={13} strokeWidth={2.25} />
              Quick check
            </Link>
          )}
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-4 text-[12px]">
        {personal && (
          <>
            <StatusPill state={node.state} cleared={node.cleared} />
            <Dot />
          </>
        )}
        <span className="text-[var(--text-secondary)]">{difficultyLabel[node.difficulty]}</span>
        <Dot />
        <span className="tabular-nums text-[var(--text-secondary)]">~{node.estimatedHours}h</span>
        <Dot />
        <span className="tabular-nums text-[var(--text-secondary)]">+{node.xp} xp when proven</span>
        {showProgress && (
          <>
            <Dot />
            <span className="font-medium tabular-nums text-[var(--accent-text)]">
              {node.lessonsDone} of {node.lessonsTotal} lessons
            </span>
          </>
        )}
      </div>

      {showProgress && (
        <div className="mt-4 h-[3px] w-full max-w-md overflow-hidden rounded-full bg-[var(--surface-3)]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full bg-[var(--accent)]"
          />
        </div>
      )}
    </motion.section>
  );
}

function Dot() {
  return <span className="text-[var(--text-muted)] opacity-50">·</span>;
}

function StatusPill({ state, cleared }: { state: NodeState; cleared: boolean }) {
  const styles: Record<NodeState, { label: string; text: string; dot: string }> = {
    locked: { label: 'Locked', text: 'text-[var(--text-muted)]', dot: 'bg-[var(--text-muted)]' },
    open: {
      label: 'Ready to start',
      text: 'text-[var(--text-secondary)]',
      dot: 'bg-[var(--text-secondary)]',
    },
    'in-progress': {
      label: cleared ? 'Lessons finished' : 'In progress',
      text: 'text-[var(--accent-text)]',
      dot: 'bg-[var(--accent)]',
    },
    done: {
      label: 'Proven',
      text: 'text-[var(--skill-completed)]',
      dot: 'bg-[var(--skill-completed)]',
    },
  };
  const s = styles[state];
  return (
    <span className={cn('inline-flex items-center gap-1.5 font-medium', s.text)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', s.dot)} />
      {s.label}
    </span>
  );
}
