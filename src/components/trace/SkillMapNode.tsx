'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, CircleDashed, Lock, Moon, Unlock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { INK, PASTEL, inkAlpha, type PastelKey } from '@/components/app/ui/palette';
import type { NodeState, SkillNodeSummary } from '@/lib/skills/types';

interface SkillMapNodeProps {
  node: SkillNodeSummary;
  hue: PastelKey;
  /** The last node of a branch has no connector running down from it. */
  last: boolean;
  /** Names of the skills still in the way. Only read when the node is locked. */
  blockedBy: string[];
}

const DOT: Record<NodeState, { background: string; color: string }> = {
  done: { background: 'var(--active)', color: 'var(--active-fg)' },
  'in-progress': { background: PASTEL.mint.fill, color: INK },
  open: { background: PASTEL.gold.fill, color: INK },
  locked: { background: 'var(--panel-2)', color: 'var(--ink-3)' },
};

const ICON = { done: Check, 'in-progress': CircleDashed, open: Unlock, locked: Lock } as const;

function caption(node: SkillNodeSummary, blockedBy: string[]): string {
  switch (node.state) {
    case 'locked':
      return blockedBy.length > 0 ? `Needs ${blockedBy.join(' and ')}` : 'Locked';
    case 'done':
      return node.dimmed
        ? `Proven · dim, needs a recall · ${node.xp} xp kept`
        : `Proven · ${node.xp} xp earned`;
    case 'in-progress':
      return node.cleared
        ? 'Lessons finished · the skills after it are open'
        : `${node.lessonsDone} of ${node.lessonsTotal} lessons · +${node.xp} xp`;
    case 'open':
      return `${node.description} · +${node.xp} xp`;
  }
}

/** One row of the skill map: a state dot, its connector, and the node itself. */
export function SkillMapNode({ node, hue, last, blockedBy }: SkillMapNodeProps) {
  const reduce = useReducedMotion();
  const { state } = node;
  const locked = state === 'locked';
  // A dim node is still proven: softer name and dot, a moon and its caption say so. Text keeps full contrast.
  const dim = state === 'done' && node.dimmed;
  const Icon = dim ? Moon : ICON[state];

  const body = (
    <motion.div
      whileHover={locked || reduce ? undefined : { x: 3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className={`flex min-w-0 flex-1 items-start gap-2 rounded-[14px] px-2.5 py-2${state === 'open' || state === 'in-progress' ? ' on-pastel' : ''}`}
      style={{
        background: state === 'open' || state === 'in-progress' ? PASTEL[hue].wash : 'transparent',
      }}
    >
      <span className="min-w-0 flex-1">
        <span
          className="block text-[13.5px] font-bold leading-tight"
          style={{ color: locked ? 'var(--ink-3)' : dim ? 'var(--ink-2)' : 'var(--ink)' }}
        >
          {node.name}
        </span>
        <span className={cn('mt-0.5 block text-[11.5px] leading-[1.4]', dim ? 'text-[var(--ink)]' : 'text-[var(--ink-2)]')}>
          {caption(node, blockedBy)}
        </span>
      </span>
      {!locked && (
        <span className="mt-0.5 shrink-0 text-[var(--ink-2)]">
          <ArrowRight size={14} strokeWidth={2.2} />
        </span>
      )}
    </motion.div>
  );

  return (
    <li className="relative flex gap-2.5">
      <span className="relative flex w-6 shrink-0 flex-col items-center">
        <span
          className={cn('z-[1] flex h-6 w-6 items-center justify-center rounded-full', dim && 'opacity-75')}
          style={DOT[state]}
          aria-hidden
        >
          <Icon size={state === 'done' ? 12 : 11} strokeWidth={state === 'done' ? 3 : 2.4} />
        </span>
        {!last && (
          <span
            className="absolute top-6 h-[calc(100%-1.5rem)] w-[2px]"
            style={{ background: state === 'done' ? inkAlpha(0.25) : 'var(--line)' }}
          />
        )}
      </span>

      <div className="min-w-0 flex-1 pb-3">
        {locked ? (
          body
        ) : (
          <Link
            href={`/skills/${node.slug}`}
            className="flex rounded-[14px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"
            aria-label={`${node.name}, ${dim ? 'proven, needs a recall' : state === 'done' ? 'proven' : state === 'open' ? 'open' : 'in progress'}`}
          >
            {body}
          </Link>
        )}
      </div>
    </li>
  );
}
