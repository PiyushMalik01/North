'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { fetchSkillTrees } from '@/lib/platform/sync';
import type { SkillDifficulty, SkillNodeSummary, SkillTreeDTO } from '@/lib/skills/types';

export type KnownSkills = Record<string, SkillDifficulty>;

/** Mirrors the server limit on one set of claims. */
export const MAX_KNOWN = 50;

const LEVELS: { value: SkillDifficulty; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

/** The picker sits on the dark public pages and on the cream signed-in app, so colours come from props. */
const TONES = {
  public: {
    text: 'text-[var(--text-primary)]',
    muted: 'text-[var(--text-muted)]',
    line: 'border-[var(--border-color)] hover:border-[var(--border-hover)]',
    on: 'bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]',
    box: 'border-[var(--border-color)]',
    boxOn: 'border-[var(--accent)]',
  },
  app: {
    text: 'text-[var(--ink)]',
    muted: 'text-[var(--ink-2)]',
    line: 'border-[var(--line-2)] hover:border-[var(--ink-3)]',
    on: 'bg-[var(--active)] text-[var(--active-fg)] border-[var(--active)]',
    box: 'border-[var(--line-2)]',
    boxOn: 'border-[var(--active)]',
  },
} as const;

interface PickerProps {
  /** Shown when the skills fail to load. */
  failedText?: string;
  value: KnownSkills;
  onChange: (next: KnownSkills) => void;
  tone: keyof typeof TONES;
}

/** Every skill of every published tree, by branch, each a toggle with a level once picked. */
export function KnownSkillsPicker({ value, onChange, tone, failedText = 'Could not load the skills.' }: PickerProps) {
  const [trees, setTrees] = useState<SkillTreeDTO[] | null | 'failed'>(null);
  const t = TONES[tone];

  useEffect(() => {
    let current = true;
    void fetchSkillTrees().then((out) => {
      if (current) setTrees(out ?? 'failed');
    });
    return () => {
      current = false;
    };
  }, []);

  if (trees === null) return <p className={cn('text-sm', t.muted)}>Loading skills...</p>;
  if (trees === 'failed') return <p className={cn('text-sm', t.muted)}>{failedText}</p>;

  const count = Object.keys(value).length;
  const toggle = (id: string) => {
    const { [id]: removed, ...rest } = value;
    if (removed) onChange(rest);
    else if (count < MAX_KNOWN) onChange({ ...value, [id]: 'beginner' });
  };

  return (
    <div className="space-y-6">
      {trees.map((tree) => (
        <div key={tree.id} className="space-y-4">
          {trees.length > 1 && <h3 className={cn('text-sm font-semibold', t.text)}>{tree.name}</h3>}
          {groupByBranch(tree).map((group) => (
            <div key={group.name} className="space-y-2">
              <p className={cn('text-[11px] font-semibold uppercase tracking-[0.14em]', t.muted)}>{group.name}</p>
              <ul className="space-y-2">
                {group.nodes.map((node) => (
                  <li key={node.id}>
                    <SkillToggle
                      node={node}
                      placed={node.placed}
                      level={value[node.id]}
                      t={t}
                      onToggle={() => toggle(node.id)}
                      onLevel={(level) => onChange({ ...value, [node.id]: level })}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
      {count >= MAX_KNOWN && <p className={cn('text-xs', t.muted)}>That is the most you can pick ({MAX_KNOWN}).</p>}
    </div>
  );
}

function groupByBranch(tree: SkillTreeDTO) {
  const names = new Map(tree.branches.map((b) => [b.id, b.name]));
  const groups = new Map<string, SkillNodeSummary[]>();
  for (const node of tree.nodes) {
    const name = (node.branchId && names.get(node.branchId)) || 'Other';
    groups.set(name, [...(groups.get(name) ?? []), node]);
  }
  return [...groups].map(([name, nodes]) => ({ name, nodes }));
}

interface ToggleProps {
  node: SkillNodeSummary;
  level: SkillDifficulty | undefined;
  /** A passed placement stays: it was earned on that claim. */
  placed: boolean;
  t: (typeof TONES)[keyof typeof TONES];
  onToggle: () => void;
  onLevel: (level: SkillDifficulty) => void;
}

function SkillToggle({ node, level, placed, t, onToggle, onLevel }: ToggleProps) {
  if (placed) {
    return (
      <div className={cn('flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm', t.boxOn, t.text)}>
        <span>{node.name}</span>
        <span className={cn('text-xs', t.muted)}>Placed</span>
      </div>
    );
  }
  return (
    <div className={cn('rounded-xl border px-3 py-2.5 transition-colors', level ? t.boxOn : t.box)}>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={!!level}
        className={cn('flex w-full items-center justify-between gap-3 text-left text-sm', t.text)}
      >
        <span>{node.name}</span>
        <span className={cn('text-xs', t.muted)}>{level ? 'I know this' : 'Add'}</span>
      </button>
      {level && (
        <div role="group" aria-label={`Your level in ${node.name}`} className="mt-2 flex flex-wrap gap-1.5">
          {LEVELS.map((l) => (
            <button
              key={l.value}
              type="button"
              aria-pressed={level === l.value}
              onClick={() => onLevel(l.value)}
              className={cn(
                'rounded-full border px-3 py-1 text-xs transition-colors',
                level === l.value ? t.on : cn('bg-transparent', t.muted, t.line)
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
