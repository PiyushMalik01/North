'use client';

import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { TraceBranch, TraceNode } from '@/data/platform/trace';
import { PASTEL, type PastelKey } from '@/components/app/ui/palette';
import { ancestors, descendants, layoutGraph, stateOf } from './skillGraph';
import { TreeNode } from './TreeNode';

/**
 * The skill tree as a graph: branches are lanes, tiers are rows, and every
 * prerequisite is a drawn line, including the ones that cross branches. Hover
 * or focus a node to light its whole chain; click it to open its details.
 */
export function SkillTreeGraph({
  nodes,
  branches,
  completed,
  hueOf,
  selectedId,
  onSelect,
}: {
  nodes: TraceNode[];
  branches: TraceBranch[];
  completed: ReadonlySet<string>;
  hueOf: (branchId: string) => PastelKey;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  const [hoverId, setHoverId] = useState<string | null>(null);
  const layout = useMemo(
    () =>
      layoutGraph(
        nodes,
        branches.map((b) => b.id),
        completed
      ),
    [nodes, branches, completed]
  );

  // The chain lit up: the hovered node (or the selected one) with everything it
  // needs and everything it opens.
  const focusId = hoverId ?? selectedId;
  const lit = useMemo(() => {
    if (!focusId) return null;
    return new Set([focusId, ...ancestors(focusId, nodes), ...descendants(focusId, nodes)]);
  }, [focusId, nodes]);

  const ordered = [...nodes].sort(
    (a, b) => a.tier - b.tier || a.branchId.localeCompare(b.branchId)
  );

  return (
    <div className="overflow-x-auto rounded-[24px] bg-[var(--panel)] p-5 ring-1 ring-[var(--line)]">
      <div className="relative mx-auto" style={{ width: layout.width, height: layout.height }}>
        {/* lanes */}
        {layout.lanes.map((lane) => {
          const branch = branches.find((b) => b.id === lane.branchId);
          const hue = hueOf(lane.branchId);
          const total = nodes.filter((n) => n.branchId === lane.branchId).length;
          const done = nodes.filter(
            (n) => n.branchId === lane.branchId && completed.has(n.id)
          ).length;
          return (
            <div
              key={lane.branchId}
              className="absolute bottom-0 top-0 rounded-[20px]"
              style={{ left: lane.left, width: lane.width, background: PASTEL[hue].wash }}
            >
              <div className="flex items-baseline justify-between gap-2 px-4 pt-3.5">
                <p className="truncate text-[13.5px] font-extrabold capitalize text-[var(--ink)]">
                  {branch?.name}
                </p>
                <p className="shrink-0 text-[11.5px] font-semibold tabular-nums text-[var(--ink-2)]">
                  {done}/{total}
                </p>
              </div>
            </div>
          );
        })}

        {/* edges */}
        <svg
          className="pointer-events-none absolute inset-0"
          width={layout.width}
          height={layout.height}
          aria-hidden
        >
          {layout.edges.map((e, i) => {
            const active = !lit || (lit.has(e.from) && lit.has(e.to));
            const stroke =
              e.kind === 'done'
                ? 'var(--ink)'
                : e.kind === 'ready'
                  ? 'var(--accent-text)'
                  : 'var(--ink-3)';
            return (
              <motion.path
                key={`${e.from}-${e.to}`}
                d={e.d}
                fill="none"
                stroke={stroke}
                strokeWidth={e.kind === 'locked' ? 2 : 2.5}
                strokeDasharray={e.kind === 'locked' ? '5 6' : undefined}
                strokeLinecap="round"
                initial={reduce ? false : { pathLength: 0, opacity: 1 }}
                animate={{ pathLength: 1, opacity: active ? 1 : 0.18 }}
                transition={{
                  pathLength: { duration: 0.7, delay: 0.15 + i * 0.03, ease: [0.16, 1, 0.3, 1] },
                  opacity: { duration: 0.2 },
                }}
              />
            );
          })}
        </svg>

        {/* nodes */}
        <ol aria-label="Skills, in the order they open" className="contents">
          {ordered.map((n) => {
            const p = layout.nodes.get(n.id);
            if (!p) return null;
            const state = stateOf(n, completed);
            return (
              <li key={n.id} className="contents">
                <TreeNode
                  node={n}
                  state={state}
                  hue={hueOf(n.branchId)}
                  x={p.x}
                  y={p.y}
                  selected={selectedId === n.id}
                  dimmed={!!lit && !lit.has(n.id)}
                  onSelect={() => onSelect(n.id)}
                  onHover={(on) => setHoverId(on ? n.id : null)}
                />
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
