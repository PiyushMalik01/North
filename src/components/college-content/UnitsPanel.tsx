'use client';

import { useState } from 'react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import type { AdminTree } from '@/lib/skills/admin';
import { unitCreateOp, unitUpdateOp } from '@/lib/college-content/logic';
import { ErrorNote } from './ErrorNote';
import { salt, type Ops } from './types';
import { btnPrimary, btnQuiet, inputCls } from './ui';

function UnitRow({ unit, busy, op }: { unit: AdminTree['branches'][number] } & Pick<Ops, 'busy' | 'op'>) {
  const [name, setName] = useState(unit.name);
  return (
    <li className="flex flex-wrap items-center gap-2">
      <label htmlFor={`u-${unit.id}`} className="sr-only">Unit name</label>
      <input id={`u-${unit.id}`} className={`${inputCls} flex-1 basis-48`} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
      <button type="button" className={btnQuiet} disabled={busy || !name.trim() || name.trim() === unit.name} onClick={() => void op(unitUpdateOp(unit.id, name))}>Rename</button>
    </li>
  );
}

/** Units group a subject's topics. Add and rename only. */
export function UnitsPanel({ tree, busy, op, failIn }: { tree: AdminTree } & Ops) {
  const [name, setName] = useState('');
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim() && (await op(unitCreateOp(tree.id, name, salt())))) setName('');
  }
  return (
    <Panel>
      <PanelTitle>Units</PanelTitle>
      <div className="mt-3"><ErrorNote fail={failIn('unit')} /></div>
      <p className="mt-1 text-[12.5px] text-[var(--ink-2)]">Units group the topics, for example Unit 1: Limits.</p>
      <ul className="mt-3 grid gap-2">{tree.branches.map((u) => <UnitRow key={u.id} unit={u} busy={busy} op={op} />)}</ul>
      <form onSubmit={(e) => void add(e)} className="mt-3 flex flex-wrap items-center gap-2">
        <label htmlFor="u-new" className="sr-only">New unit name</label>
        <input id="u-new" className={`${inputCls} flex-1 basis-48`} placeholder="New unit name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        <button type="submit" className={btnPrimary} disabled={busy || !name.trim()}>Add unit</button>
      </form>
    </Panel>
  );
}
