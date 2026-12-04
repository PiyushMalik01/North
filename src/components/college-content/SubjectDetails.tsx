'use client';

import { useState } from 'react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import type { AdminTree } from '@/lib/skills/admin';
import { liveTopics, treeUpdateOp } from '@/lib/college-content/logic';
import { ErrorNote } from './ErrorNote';
import type { Ops } from './types';
import { Field, Toggle, btnPrimary, inputCls } from './ui';

/** Rename and describe the subject, and publish it. */
export function SubjectDetails({ tree, busy, op, failIn }: { tree: AdminTree } & Ops) {
  const [name, setName] = useState(tree.name);
  const [description, setDescription] = useState(tree.description);
  const [problem, setProblem] = useState<string | null>(null);
  const dirty = name.trim() !== tree.name || description.trim() !== tree.description;
  const empty = liveTopics(tree).length === 0;

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !description.trim()) return setProblem('A subject needs a name and a description.');
    setProblem(null);
    void op(treeUpdateOp(tree.id, { name: name.trim(), description: description.trim() }));
  }

  return (
    <Panel>
      <PanelTitle>Details</PanelTitle>
      <div className="mt-3"><ErrorNote fail={failIn('tree')} /></div>
      <form onSubmit={save} className="mt-3 grid gap-4" noValidate>
        <Field id="sd-name" label="Name"><input id="sd-name" className={inputCls} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} /></Field>
        <Field id="sd-desc" label="Description"><textarea id="sd-desc" className={inputCls} rows={3} value={description} maxLength={600} onChange={(e) => setDescription(e.target.value)} /></Field>
        <p className="break-all text-[12.5px] text-[var(--ink-2)]">Stored slug: <span className="font-bold text-[var(--ink)]">{tree.slug}</span></p>
        {problem && <p role="alert" className="text-[13px] font-bold text-[var(--ink)]">{problem}</p>}
        <div><button type="submit" className={btnPrimary} disabled={busy || !dirty}>{busy ? 'Saving...' : 'Save details'}</button></div>
      </form>
      <div className="mt-5 border-t border-[var(--line)] pt-4">
        <Toggle id="sd-pub" label={tree.published ? 'Published' : 'Not published'} checked={tree.published} disabled={busy || (empty && !tree.published)} onChange={(v) => void op(treeUpdateOp(tree.id, { published: v }))} />
        <p className="text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
          Publishing needs at least one topic. A published subject is visible to verified members of your college only; a draft is visible to staff.
          {empty && !tree.published && ' Add a topic first.'}
        </p>
      </div>
    </Panel>
  );
}
