'use client';

import { memo } from 'react';
import { Check, Lock, Sparkles } from 'lucide-react';
import type { TraceNode } from '@/data/platform/trace';
import { PASTEL, type PastelKey } from '@/components/app/ui/palette';
import { cn } from '@/lib/utils';
import { GEOMETRY, type NodeState } from './skillGraph';

const STATE_LABEL: Record<NodeState, string> = {
  done: 'proven',
  open: 'open now',
  locked: 'locked',
};

/**
 * One skill on the tree: a button whose look says proven, open now or locked.
 * Memoised with id-based callbacks, so selecting one node re-renders only the
 * nodes whose look actually changes.
 */
export const TreeNode = memo(function TreeNode({
  node,
  state,
  hue,
  x,
  y,
  selected,
  dimmed,
  onSelect,
  onHover,
}: {
  node: TraceNode;
  state: NodeState;
  hue: PastelKey;
  x: number;
  y: number;
  selected: boolean;
  dimmed: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const g = GEOMETRY;
  return (
    <button
      type="button"
      onClick={() => onSelect(node.id)}
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(node.id)}
      onBlur={() => onHover(null)}
      aria-pressed={selected}
      aria-label={`${node.title}, ${STATE_LABEL[state]}, ${node.xp} xp`}
      className={cn(
        'absolute flex items-center gap-2.5 rounded-[16px] px-3 text-left transition-[opacity,transform] duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--panel)]',
        'hover:-translate-y-0.5 motion-reduce:hover:translate-y-0',
        state === 'done' &&
          'bg-[var(--ink)] text-white shadow-[0_6px_16px_-8px_rgba(27,25,23,0.55)]',
        state === 'open' &&
          'bg-[var(--c-yellow)] text-[var(--ink)] shadow-[0_8px_20px_-10px_rgba(176,138,20,0.7)] ring-2 ring-[var(--c-yellow-d)]',
        state === 'locked' && 'bg-[var(--panel)] text-[var(--ink-2)] ring-1 ring-[var(--line-2)]',
        selected && 'ring-[3px] ring-[var(--ink)] ring-offset-2 ring-offset-[var(--panel)]',
        dimmed && 'opacity-35'
      )}
      style={{ left: x, top: y, width: g.nodeW, height: g.nodeH }}
    >
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          state === 'done' && 'bg-white/15 text-white',
          state === 'open' && 'bg-white/70 text-[var(--ink)]',
          state === 'locked' && 'text-[var(--ink-2)]'
        )}
        style={state === 'locked' ? { background: PASTEL[hue].wash } : undefined}
        aria-hidden
      >
        {state === 'done' ? (
          <Check size={15} strokeWidth={3} />
        ) : state === 'open' ? (
          <Sparkles size={15} strokeWidth={2.2} />
        ) : (
          <Lock size={13} strokeWidth={2.4} />
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-bold leading-[1.2]">{node.title}</span>
        <span
          className={cn(
            'mt-0.5 block text-[11px] font-semibold tabular-nums',
            state === 'done' ? 'text-white/70' : 'text-[var(--ink-2)]'
          )}
        >
          {state === 'done' ? 'proven' : `+${node.xp} xp`}
        </span>
      </span>
    </button>
  );
});
