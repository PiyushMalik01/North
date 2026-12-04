'use client';

import { useState } from 'react';
import type { AdminNode } from '@/lib/skills/admin';
import { prerequisitesOp } from '@/lib/college-content/logic';
import type { Ops } from './types';
import { btnPrimary, btnQuiet } from './ui';

/** Choose which other topics of the subject must come first. */
export function PrereqPicker({ node, others, busy, op, onClose }: { node: AdminNode; others: AdminNode[] } & Pick<Ops, 'busy' | 'op'> & { onClose: () => void }) {
  const [picked, setPicked] = useState(() => new Set(node.prerequisiteIds));
  const toggle = (id: string) => setPicked((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <fieldset className="grid gap-1">
      <legend className="mb-1 text-[12.5px] font-bold text-[var(--ink)]">Topics that come first</legend>
      {others.length === 0 && <p className="text-[12.5px] text-[var(--ink-2)]">There are no other topics yet.</p>}
      {others.map((o) => (
        <label key={o.id} className="flex min-h-11 items-center gap-3 text-[13px] text-[var(--ink)]">
          <input type="checkbox" className="size-5 shrink-0 accent-[var(--active)]" checked={picked.has(o.id)} onChange={() => toggle(o.id)} />
          <span className="min-w-0 break-words">{o.name}</span>
        </label>
      ))}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={btnPrimary} disabled={busy} onClick={() => void op(prerequisitesOp(node.id, [...picked])).then((ok) => ok && onClose())}>{busy ? 'Saving...' : 'Save prerequisites'}</button>
        <button type="button" className={btnQuiet} disabled={busy} onClick={onClose}>Cancel</button>
      </div>
    </fieldset>
  );
}
