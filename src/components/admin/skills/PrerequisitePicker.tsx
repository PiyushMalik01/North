'use client';

import { wouldCreateCycle } from '@/lib/skills/state';
import type { AdminTree } from '@/lib/skills/admin';

interface PrerequisitePickerProps {
  tree: AdminTree;
  /** The skill being edited. Absent while creating one. */
  nodeId?: string;
  selected: string[];
  onChange: (ids: string[]) => void;
}

/**
 * Tick the skills this one depends on. A choice that would make a skill depend
 * on itself is greyed out here; the server refuses it as well.
 */
export function PrerequisitePicker({ tree, nodeId, selected, onChange }: PrerequisitePickerProps) {
  const live = tree.nodes.filter((n) => !n.retired && n.id !== nodeId);
  // The graph without this skill's own edges: that is what a new edge joins.
  const graph = tree.nodes.map((n) => ({
    id: n.id,
    prerequisiteIds: n.id === nodeId ? [] : n.prerequisiteIds,
  }));

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Prerequisites</legend>
      <p className="text-xs text-muted-foreground">
        Skills a learner must finish the lessons of before this one opens.
      </p>
      {live.length === 0 ? (
        <p className="text-sm text-muted-foreground">No other skills in this tree yet.</p>
      ) : (
        <ul className="grid max-h-44 gap-1 overflow-y-auto rounded-md border border-border p-2 sm:grid-cols-2">
          {live.map((n) => {
            const loops = !!nodeId && wouldCreateCycle(graph, nodeId, n.id);
            return (
              <li key={n.id}>
                <label
                  className={
                    loops
                      ? 'flex items-center gap-2 text-sm text-muted-foreground'
                      : 'flex cursor-pointer items-center gap-2 text-sm'
                  }
                  title={
                    loops ? 'This skill already depends on the one you are editing.' : undefined
                  }
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(n.id)}
                    disabled={loops}
                    onChange={() => toggle(n.id)}
                    className="size-4 accent-[var(--primary)]"
                  />
                  <span className="truncate">{n.name}</span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
