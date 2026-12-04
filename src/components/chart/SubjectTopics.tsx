'use client';

import { Check, Circle } from 'lucide-react';
import { useSkillStore } from '@/store/skillStore';
import type { SkillNodeSummary } from '@/lib/skills/types';

/**
 * The topics of one subject, by unit, read from the skill store.
 * Topics are not links: the skill page opens a skill by slug in the main tree only, so a subject
 * topic would answer "not found".
 */
export function SubjectTopics({ slug }: { slug: string }) {
  const { trees, hydrated, loadFailed, refresh } = useSkillStore();
  const tree = trees.find((t) => t.slug === slug && t.kind === 'subject');

  if (!tree) {
    if (loadFailed) {
      return (
        <p className="text-[12.5px] text-[var(--ink-2)]" role="alert">
          Topics did not load.{' '}
          <button type="button" onClick={() => void refresh()} className="min-h-11 font-bold underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--ink)]">
            Try again
          </button>
        </p>
      );
    }
    return (
      <p className="text-[12.5px] text-[var(--ink-2)]" aria-busy={!hydrated}>
        {hydrated ? 'The topics for this subject are not ready yet.' : 'Loading topics...'}
      </p>
    );
  }

  const groups = [
    ...tree.branches.map((b) => ({ id: b.id, name: b.name, nodes: tree.nodes.filter((n) => n.branchId === b.id) })),
    { id: 'none', name: 'Other topics', nodes: tree.nodes.filter((n) => !n.branchId || !tree.branches.some((b) => b.id === n.branchId)) },
  ].filter((g) => g.nodes.length > 0);

  if (groups.length === 0) return <p className="text-[12.5px] text-[var(--ink-2)]">No topics yet.</p>;
  const byTier = (a: SkillNodeSummary, b: SkillNodeSummary) => a.tier - b.tier;

  return (
    <div className="flex flex-col gap-3">
      {groups.map((g) => (
        <div key={g.id}>
          <h4 className="text-[12px] font-bold uppercase tracking-wide text-[var(--ink-2)]">{g.name}</h4>
          <ul className="mt-1 flex flex-col gap-1">
            {[...g.nodes].sort(byTier).map((n) => (
              <li key={n.id} className="flex items-start gap-2 text-[13px] text-[var(--ink)]">
                {n.cleared ? (
                  <Check size={14} strokeWidth={3} className="mt-0.5 shrink-0" aria-label="Cleared" />
                ) : (
                  <Circle size={14} className="mt-0.5 shrink-0 text-[var(--ink-3)]" aria-label="Not cleared yet" />
                )}
                <span className="min-w-0 break-words">{n.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
