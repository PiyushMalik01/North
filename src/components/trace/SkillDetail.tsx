'use client';

import Link from 'next/link';
import { ArrowRight, Check, Lock, Sparkles, X } from 'lucide-react';
import type { TraceBranch, TraceNode } from '@/data/platform/trace';
import { PASTEL, type PastelKey } from '@/components/app/ui/palette';
import { cn } from '@/lib/utils';
import { stateOf, type NodeState } from './skillGraph';
import { SkillResources } from './SkillResources';

const COPY: Record<NodeState, { label: string; tint: string }> = {
  done: { label: 'Proven', tint: 'bg-[var(--ink)] text-white' },
  open: { label: 'Open now', tint: 'bg-[var(--c-yellow)] text-[var(--ink)]' },
  locked: { label: 'Locked', tint: 'bg-[var(--panel-2)] text-[var(--ink-2)]' },
};

/** Everything about one skill: what it is, what it needs, what it opens, and how to prove it. */
export function SkillDetail({
  node,
  nodes,
  branches,
  completed,
  hue,
  onSelect,
  onClose,
}: {
  node: TraceNode;
  nodes: TraceNode[];
  branches: TraceBranch[];
  completed: ReadonlySet<string>;
  hue: PastelKey;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const state = stateOf(node, completed);
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const needs = node.deps.map((d) => byId.get(d)).filter((n): n is TraceNode => !!n);
  const unlocks = nodes.filter((n) => n.deps.includes(node.id));
  const missing = needs.filter((n) => !completed.has(n.id));
  const branch = branches.find((b) => b.id === node.branchId);

  return (
    <section
      aria-live="polite"
      aria-label={`${node.title} details`}
      className="mt-3.5 rounded-[24px] bg-[var(--panel)] p-5 ring-1 ring-[var(--line)] sm:p-6"
    >
      <div className="flex items-start gap-4">
        <span
          className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-[16px] text-[var(--ink)] sm:flex"
          style={{ background: PASTEL[hue].fill }}
          aria-hidden
        >
          {state === 'done' ? (
            <Check size={20} strokeWidth={2.6} />
          ) : state === 'open' ? (
            <Sparkles size={20} strokeWidth={2} />
          ) : (
            <Lock size={18} strokeWidth={2.2} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn('rounded-full px-2.5 py-0.5 text-[11px] font-bold', COPY[state].tint)}
            >
              {COPY[state].label}
            </span>
            <span className="text-[12px] font-semibold text-[var(--ink-2)]">
              <span className="capitalize">{branch?.name}</span> · tier {node.tier + 1} · {node.xp}{' '}
              xp
            </span>
          </div>
          <h3 className="mt-1.5 text-[20px] font-extrabold tracking-[-0.01em] text-[var(--ink)]">
            {node.title}
          </h3>
          <p className="mt-1 max-w-[62ch] text-[13.5px] leading-[1.55] text-[var(--ink-2)]">
            {node.summary}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--ink-2)] transition-colors hover:bg-[var(--panel-2)] hover:text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
        >
          <X size={18} strokeWidth={2.2} />
        </button>
      </div>

      <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
        <Related
          title="Needs"
          empty="Nothing. This is where the path starts."
          items={needs}
          completed={completed}
          onSelect={onSelect}
        />
        <Related
          title="Unlocks"
          empty="Nothing further on this path yet."
          items={unlocks}
          completed={completed}
          onSelect={onSelect}
        />
      </div>

      <SkillResources nodeId={node.id} title={node.title} />

      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-5">
        {state === 'open' && node.proveId ? (
          <Link
            href={`/prove?a=${node.proveId}`}
            className="flex h-11 items-center gap-2 rounded-full bg-[var(--active)] px-5 text-[13.5px] font-bold text-[var(--active-fg)] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
          >
            Prove {node.title}
            <ArrowRight size={15} strokeWidth={2.4} aria-hidden />
          </Link>
        ) : null}
        <p className="text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
          {state === 'done'
            ? `Proven. ${unlocks.length ? `It counts toward ${unlocks.map((u) => u.title).join(' and ')}.` : ''}`
            : state === 'open'
              ? node.proveId
                ? 'Pass its assessment in prove to mark it proven and open what comes next.'
                : 'Its assessment is not published yet. Learn it in trace for now.'
              : `Prove ${missing.map((m) => m.title).join(' and ')} first.`}
        </p>
      </div>
    </section>
  );
}

function Related({
  title,
  empty,
  items,
  completed,
  onSelect,
}: {
  title: string;
  empty: string;
  items: TraceNode[];
  completed: ReadonlySet<string>;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="rounded-[18px] bg-[var(--panel-2)] p-4">
      <p className="text-[12px] font-bold text-[var(--ink)]">{title}</p>
      {items.length === 0 ? (
        <p className="mt-1.5 text-[12.5px] text-[var(--ink-2)]">{empty}</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {items.map((n) => {
            const s = stateOf(n, completed);
            return (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => onSelect(n.id)}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]',
                    s === 'done' && 'bg-[var(--ink)] text-white',
                    s === 'open' && 'bg-[var(--c-yellow)] text-[var(--ink)]',
                    s === 'locked' &&
                      'bg-[var(--panel)] text-[var(--ink-2)] ring-1 ring-[var(--line-2)] hover:text-[var(--ink)]'
                  )}
                >
                  {s === 'done' ? (
                    <Check size={13} strokeWidth={3} aria-hidden />
                  ) : s === 'locked' ? (
                    <Lock size={12} strokeWidth={2.4} aria-hidden />
                  ) : (
                    <Sparkles size={13} strokeWidth={2.2} aria-hidden />
                  )}
                  {n.title}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
