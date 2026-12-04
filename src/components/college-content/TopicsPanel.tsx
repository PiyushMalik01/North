'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import type { AdminTree } from '@/lib/skills/admin';
import { emptyTopic, topicCreateOp, topicsByUnit } from '@/lib/college-content/logic';
import { ErrorNote } from './ErrorNote';
import { TopicForm } from './TopicForm';
import { TopicRow } from './TopicRow';
import { salt, type Ops } from './types';
import { btnPrimary } from './ui';

/** The subject's topics, split by unit, with add. Retire hides a topic; restore brings it back. */
export function TopicsPanel({ tree, busy, op, failIn }: { tree: AdminTree } & Ops) {
  const [adding, setAdding] = useState(false);
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PanelTitle>Topics</PanelTitle>
        {!adding && <button type="button" className={btnPrimary} onClick={() => setAdding(true)}><Plus size={14} /> Add topic</button>}
      </div>
      {adding && (
        <div className="mt-3 rounded-[18px] border border-[var(--line-2)] p-3.5">
          <ErrorNote fail={failIn('node.create')} />
          <TopicForm idp="t-new" initial={emptyTopic()} units={tree.branches} busy={busy} submitLabel="Add topic" onCancel={() => setAdding(false)}
            onSubmit={async (fields) => { const ok = await op(topicCreateOp(tree.id, fields, salt())); if (ok) setAdding(false); return ok; }} />
        </div>
      )}
      {tree.nodes.length === 0 && !adding && <p className="mt-3 text-[13px] text-[var(--ink-2)]">No topics yet. Add one to be able to publish.</p>}
      {topicsByUnit(tree).filter((g) => g.nodes.length > 0).map((g) => (
        <section key={g.unit?.id ?? 'none'} className="mt-4" aria-label={g.unit?.name ?? 'Topics without a unit'}>
          <h3 className="mb-2 text-[12px] font-bold uppercase tracking-[0.1em] text-[var(--ink-3)]">{g.unit?.name ?? 'No unit'}</h3>
          <ul className="grid gap-2.5">{g.nodes.map((n) => <TopicRow key={n.id} node={n} tree={tree} busy={busy} op={op} failIn={failIn} />)}</ul>
        </section>
      ))}
    </Panel>
  );
}
