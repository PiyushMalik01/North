'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { GitFork, List } from 'lucide-react';
import { useProgressStore } from '@/store/progressStore';
import { traceBranches, traceNodes } from '@/data/platform/trace';
import { Explain } from '@/components/app/ui/Explain';
import { Pills } from '@/components/app/ui/Pills';
import { type PastelKey } from '@/components/app/ui/palette';
import { cn } from '@/lib/utils';
import { stateOf } from './skillGraph';
import { SkillDetail } from './SkillDetail';
import { SkillList } from './SkillList';
import { SkillTreeGraph } from './SkillTreeGraph';

/**
 * The skill map. Two views over the same nodes:
 *
 * - Tree: branches as lanes, tiers as columns, every prerequisite drawn, so the
 *   cross-branch links (React needs both JavaScript and CSS) are visible.
 * - List: one column per branch, the original layout, and the only view on
 *   small screens where a wide graph does not fit.
 *
 * Selecting a node opens its details below: what it needs, what it unlocks,
 * and the assessment that proves it.
 */

const BRANCH_HUE: Record<string, PastelKey> = {
  web: 'blue',
  react: 'purple',
  craft: 'mint',
  ai: 'salmon',
};
const hueOf = (branchId: string): PastelKey => BRANCH_HUE[branchId] ?? 'blue';

export function SkillMap() {
  const completedIds = useProgressStore((s) => s.completedNodeIds);
  const completed = useMemo(() => new Set(completedIds), [completedIds]);
  const [view, setView] = useState<'tree' | 'list'>('tree');

  // Start with the nearest open skill selected, so the panel answers "what now?" on arrival.
  const firstOpen = useMemo(
    () =>
      [...traceNodes]
        .sort((a, b) => Number(!!b.proveId) - Number(!!a.proveId) || a.tier - b.tier)
        .find((n) => stateOf(n, completed) === 'open')?.id ?? null,
    [completed]
  );
  const [picked, setPicked] = useState<string | null | undefined>(undefined);
  const selectedId = picked === undefined ? firstOpen : picked;
  const selected = traceNodes.find((n) => n.id === selectedId) ?? null;
  const onSelect = useCallback(
    (id: string) => setPicked((cur) => ((cur === undefined ? firstOpen : cur) === id ? null : id)),
    [firstOpen]
  );

  // After a click, bring the details into view, but only if they are off-screen.
  const reduce = useReducedMotion();
  const detailRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!picked) return;
    detailRef.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [picked, reduce]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Legend tone="bg-[var(--ink)]" label="Proven" />
        <Legend tone="bg-[var(--c-yellow)] ring-2 ring-[var(--c-yellow-d)]" label="Open now" />
        <Legend tone="bg-[var(--panel)] ring-1 ring-[var(--line-2)]" label="Locked" />
        <span className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--ink-2)]">
          A skill opens when every skill it needs is proven
          <Explain text="Lines run from a skill to the skills it opens. Some cross branches: React Basics needs both JavaScript Core and CSS. Pass a skill's assessment in prove to mark it proven." />
        </span>
        <Pills
          className="ml-auto hidden md:flex"
          size="sm"
          layoutId="skill-map-view"
          ariaLabel="Skill map view"
          value={view}
          onChange={(v) => setView(v as 'tree' | 'list')}
          options={[
            { value: 'tree', label: 'Tree', icon: GitFork },
            { value: 'list', label: 'List', icon: List },
          ]}
        />
      </div>

      {/* The tree needs width; small screens always get the list. */}
      <div className={cn('hidden', view === 'tree' && 'md:block')}>
        <SkillTreeGraph
          nodes={traceNodes}
          branches={traceBranches}
          completed={completed}
          hueOf={hueOf}
          selectedId={selectedId}
          onSelect={onSelect}
        />
        <div ref={detailRef} className="scroll-mt-4">
          {selected && (
            <SkillDetail
              node={selected}
              nodes={traceNodes}
              branches={traceBranches}
              completed={completed}
              hue={hueOf(selected.branchId)}
              onSelect={setPicked}
              onClose={() => setPicked(null)}
            />
          )}
        </div>
      </div>
      <div className={cn(view === 'tree' && 'md:hidden')}>
        <SkillList />
      </div>
    </div>
  );
}

function Legend({ tone, label }: { tone: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--ink-2)]">
      <span className={cn('h-3 w-3 rounded-full', tone)} aria-hidden />
      {label}
    </span>
  );
}
