'use client';

import { useState } from 'react';
import { Chip } from '@/components/app/ui/Chip';
import type { AdminNode, AdminTree } from '@/lib/skills/admin';
import { retireOp, topicToForm, topicUpdateOp } from '@/lib/college-content/logic';
import { ErrorNote } from './ErrorNote';
import { PrereqPicker } from './PrereqPicker';
import { TopicForm } from './TopicForm';
import type { Ops } from './types';
import { btnQuiet } from './ui';

/** One topic with its actions: edit, prerequisites, retire or restore. */
export function TopicRow({ node, tree, busy, op, failIn }: { node: AdminNode; tree: AdminTree } & Ops) {
  const [mode, setMode] = useState<'view' | 'edit' | 'prereq'>('view');
  const names = new Map(tree.nodes.map((n) => [n.id, n.name]));
  const others = tree.nodes.filter((n) => n.id !== node.id && !n.retired);

  return (
    <li className="rounded-[18px] bg-[var(--panel-2)] p-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words text-[14px] font-bold text-[var(--ink)]">{node.name}</p>
          <p className="mt-0.5 break-words text-[12.5px] text-[var(--ink-2)]">{node.description}</p>
          {node.prerequisiteIds.length > 0 && (
            <p className="mt-1 break-words text-[12px] text-[var(--ink-2)]">After: {node.prerequisiteIds.map((id) => names.get(id) ?? 'a removed topic').join(', ')}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {node.retired && <Chip variant="ink">Retired</Chip>}
          <Chip>{node.difficulty}</Chip>
          <Chip>{node.estimatedHours} h</Chip>
        </div>
      </div>
      <ErrorNote fail={failIn(`node:${node.id}`)} />
      {mode === 'view' && (
        <div className="mt-3 flex flex-wrap gap-2">
          {!node.retired && <button type="button" className={btnQuiet} disabled={busy} onClick={() => setMode('edit')}>Edit<span className="sr-only"> {node.name}</span></button>}
          {!node.retired && <button type="button" className={btnQuiet} disabled={busy} onClick={() => setMode('prereq')}>Prerequisites<span className="sr-only"> of {node.name}</span></button>}
          <button type="button" className={btnQuiet} disabled={busy} onClick={() => void op(retireOp(node.id, !node.retired))}>{node.retired ? 'Restore' : 'Retire'}<span className="sr-only"> {node.name}</span></button>
          <p className="basis-full text-[12px] text-[var(--ink-2)]">Retiring removes this topic as a prerequisite of other topics. Restoring it does not bring those links back.</p>
        </div>
      )}
      {mode === 'edit' && (
        <div className="mt-3">
          <TopicForm idp={`t-${node.id}`} initial={topicToForm(node)} units={tree.branches} busy={busy} submitLabel="Save topic" onCancel={() => setMode('view')}
            onSubmit={async (fields) => { const ok = await op(topicUpdateOp(node.id, fields)); if (ok) setMode('view'); return ok; }} />
        </div>
      )}
      {mode === 'prereq' && <div className="mt-3"><PrereqPicker node={node} others={others} busy={busy} op={op} onClose={() => setMode('view')} /></div>}
    </li>
  );
}
