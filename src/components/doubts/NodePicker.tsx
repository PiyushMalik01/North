'use client';

import { useState } from 'react';
import { INPUT } from '@/components/college/shared';
import { useLoad } from '@/components/perch/api';

interface Tree {
  name: string;
  nodes: { id: string; name: string }[];
}

/** Optional: tie a doubt to a skill. Hidden when the skills cannot be loaded, since it is only a nicety. */
export default function NodePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data } = useLoad<{ trees: Tree[] }>('/api/skills/trees');
  const [q, setQ] = useState('');
  if (!data) return null;
  const all = data.trees.flatMap((t) => t.nodes.map((n) => ({ ...n, tree: t.name })));
  const needle = q.trim().toLowerCase();
  const shown = all.filter((n) => n.id === value || !needle || n.name.toLowerCase().includes(needle)).slice(0, 60);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor="doubt-node-q" className="text-[13px] font-semibold">Skill (optional)</label>
      <input id="doubt-node-q" type="search" placeholder="Search skills" autoComplete="off" className={INPUT} value={q} onChange={(e) => setQ(e.target.value)} />
      <select aria-label="Skill for this doubt" className={INPUT} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">No skill</option>
        {shown.map((n) => (
          <option key={n.id} value={n.id}>{n.name} ({n.tree})</option>
        ))}
      </select>
    </div>
  );
}
