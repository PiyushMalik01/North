'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Lock, Unlock } from 'lucide-react';
import { useProgressStore } from '@/store/progressStore';
import { traceBranches, traceNodes, type TraceNode } from '@/data/platform/trace';
import { Explain } from '@/components/app/ui/Explain';
import { Meter } from '@/components/app/ui/Meter';
import { INK, PASTEL, inkAlpha, type PastelKey } from '@/components/app/ui/palette';

/**
 * The skill map: one column per branch, nodes in dependency order.
 *
 * North had two different skill trees — a pan-and-zoom canvas at `/skills` fed
 * by its own fixture, and this data set, which nothing rendered. This is the
 * one map, drawn from the same nodes the rest of the app scores you on. It
 * reads top to bottom because that is the order you do it in, and a locked node
 * names the thing that is blocking it rather than just going grey.
 */

const BRANCH_HUE: Record<string, PastelKey> = {
  web: 'blue',
  react: 'purple',
  craft: 'mint',
};

type NodeState = 'done' | 'open' | 'locked';

export function SkillMap() {
  const completed = useProgressStore((s) => s.completedNodeIds);
  const byId = new Map(traceNodes.map((n) => [n.id, n]));

  const stateOf = (n: TraceNode): NodeState => {
    if (completed.includes(n.id)) return 'done';
    return n.deps.every((d) => completed.includes(d)) ? 'open' : 'locked';
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Legend swatch={INK} label="Proven" />
        <Legend swatch={PASTEL.gold.fill} label="Open now" />
        <Legend swatch="var(--panel-2)" label="Locked" outline />
        <span className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--ink-2)]">
          A node opens when every node it depends on is proven
          <Explain text="Dependencies run downwards inside a branch, and some nodes also depend on another branch. Pass a node's assessment in prove to mark it proven." />
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
        {traceBranches.map((branch) => {
          const nodes = traceNodes
            .filter((n) => n.branchId === branch.id)
            .sort((a, b) => a.tier - b.tier);
          const done = nodes.filter((n) => completed.includes(n.id)).length;
          const hue = BRANCH_HUE[branch.id] ?? 'blue';

          return (
            <section
              key={branch.id}
              className="flex flex-col rounded-[24px] p-[18px]"
              style={{ background: 'var(--panel)', border: '1px solid var(--line)' }}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: PASTEL[hue].fill }}
                />
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold capitalize text-[var(--ink)]">
                    {branch.name}
                  </h3>
                  <p className="mt-0.5 text-[12px] leading-[1.45] text-[var(--ink-2)]">
                    {branch.blurb}
                  </p>
                </div>
              </div>

              <div className="mt-3.5">
                <Meter
                  value={nodes.length ? (done / nodes.length) * 100 : 0}
                  hue={hue}
                  height={5}
                  caption={`${done} of ${nodes.length} proven`}
                />
              </div>

              <ol className="mt-4 flex flex-col">
                {nodes.map((node, i) => (
                  <NodeRow
                    key={node.id}
                    node={node}
                    state={stateOf(node)}
                    hue={hue}
                    last={i === nodes.length - 1}
                    blockedBy={node.deps
                      .filter((d) => !completed.includes(d))
                      .map((d) => byId.get(d)?.title ?? d)}
                  />
                ))}
              </ol>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Legend({ swatch, label, outline }: { swatch: string; label: string; outline?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--ink-2)]">
      <span
        className="h-3 w-3 rounded-full"
        style={{ background: swatch, border: outline ? '1px solid var(--line-2)' : undefined }}
      />
      {label}
    </span>
  );
}

function NodeRow({
  node,
  state,
  hue,
  last,
  blockedBy,
}: {
  node: TraceNode;
  state: NodeState;
  hue: PastelKey;
  last: boolean;
  blockedBy: string[];
}) {
  const reduce = useReducedMotion();

  const dot =
    state === 'done'
      ? { background: INK, color: '#fff' }
      : state === 'open'
        ? { background: PASTEL.gold.fill, color: INK }
        : { background: 'var(--panel-2)', color: 'var(--ink-3)' };

  const body = (
    <motion.div
      whileHover={state === 'locked' || reduce ? undefined : { x: 3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      className="flex min-w-0 flex-1 items-start gap-2 rounded-[14px] px-2.5 py-2"
      style={{ background: state === 'open' ? PASTEL[hue].wash : 'transparent' }}
    >
      <span className="min-w-0 flex-1">
        <span
          className="block text-[13.5px] font-bold leading-tight"
          style={{ color: state === 'locked' ? 'var(--ink-3)' : 'var(--ink)' }}
        >
          {node.title}
        </span>
        <span className="mt-0.5 block text-[11.5px] leading-[1.4] text-[var(--ink-2)]">
          {state === 'locked'
            ? `Needs ${blockedBy.join(' and ')}`
            : state === 'done'
              ? `Proven · ${node.xp} xp earned`
              : `${node.summary} · +${node.xp} xp`}
        </span>
      </span>
      {state === 'open' && (
        <span className="mt-0.5 shrink-0 text-[var(--ink-2)]">
          <ArrowRight size={14} strokeWidth={2.2} />
        </span>
      )}
    </motion.div>
  );

  return (
    <li className="relative flex gap-2.5">
      {/* connector */}
      <span className="relative flex w-6 shrink-0 flex-col items-center">
        <span
          className="z-[1] flex h-6 w-6 items-center justify-center rounded-full"
          style={dot}
          aria-hidden
        >
          {state === 'done' ? (
            <Check size={12} strokeWidth={3} />
          ) : state === 'open' ? (
            <Unlock size={11} strokeWidth={2.4} />
          ) : (
            <Lock size={11} strokeWidth={2.4} />
          )}
        </span>
        {!last && (
          <span
            className="absolute top-6 h-[calc(100%-1.5rem)] w-[2px]"
            style={{ background: state === 'done' ? inkAlpha(0.25) : 'var(--line)' }}
          />
        )}
      </span>

      <div className="min-w-0 flex-1 pb-3">
        {state === 'open' && node.proveId ? (
          <Link href={`/prove?a=${node.proveId}`} className="flex" aria-label={`Prove ${node.title}`}>
            {body}
          </Link>
        ) : (
          body
        )}
      </div>
    </li>
  );
}
