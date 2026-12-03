'use client';

import Link from 'next/link';
import { Check, Circle, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NodeState, SkillNodeDetail, SkillNodeRef } from '@/lib/skills/types';

interface PrereqRailProps {
  node: SkillNodeDetail;
  /** Without the learner's own state the rows are plain links, with no status. */
  personal: boolean;
}

export function PrereqRail({ node, personal }: PrereqRailProps) {
  return (
    <aside className="space-y-8">
      <Section label="Prerequisites">
        {node.prerequisites.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">None. This is a starting point.</p>
        ) : (
          <SkillRows skills={node.prerequisites} personal={personal} />
        )}
      </Section>

      <Section label="Unlocks">
        {node.dependents.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)]">Capstone. Nothing comes after.</p>
        ) : (
          <SkillRows skills={node.dependents.slice(0, 5)} personal={personal} />
        )}
      </Section>
    </aside>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <span className="h-px w-6 bg-[var(--text-muted)] opacity-60" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--text-muted)]">
          {label}
        </span>
      </div>
      {children}
    </div>
  );
}

const TEXT: Record<NodeState, string> = {
  done: 'text-[var(--text-primary)]',
  'in-progress': 'text-[var(--accent-text)]',
  open: 'text-[var(--text-secondary)]',
  locked: 'text-[var(--text-muted)]',
};

function SkillRows({ skills, personal }: { skills: SkillNodeRef[]; personal: boolean }) {
  return (
    <ul className="space-y-2">
      {skills.map((skill) => (
        <li key={skill.id}>
          <Link
            href={`/skills/${skill.slug}`}
            className={cn(
              'group -mx-2 flex items-center gap-2.5 rounded-md px-2 py-1.5',
              'transition-colors duration-150 hover:bg-[var(--surface-1)]'
            )}
          >
            {personal && <StatusGlyph state={skill.state} />}
            <span
              className={cn(
                'truncate text-sm',
                personal ? TEXT[skill.state] : 'text-[var(--text-secondary)]'
              )}
            >
              {skill.name}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function StatusGlyph({ state }: { state: NodeState }) {
  if (state === 'done') {
    return (
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[var(--skill-completed)]/20">
        <Check size={10} strokeWidth={3} className="text-[var(--skill-completed)]" />
      </span>
    );
  }
  if (state === 'in-progress') {
    return (
      <Circle size={10} strokeWidth={3} className="fill-[var(--accent)]/30 text-[var(--accent)]" />
    );
  }
  if (state === 'locked') {
    return <Lock size={10} strokeWidth={2.25} className="text-[var(--text-muted)]" />;
  }
  return <Circle size={10} strokeWidth={2.25} className="text-[var(--text-muted)]" />;
}
