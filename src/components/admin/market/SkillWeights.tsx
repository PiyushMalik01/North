'use client';

import { FIELD, type AdminMarket } from './types';

type Skill = { nodeId: string; weight: number };

/** A weight per skill node for one role: none, 1 a plus, 2 useful, 3 core. */
export function SkillWeights({
  nodes,
  skills,
  onChange,
}: {
  nodes: AdminMarket['nodes'];
  skills: Skill[];
  onChange: (skills: Skill[]) => void;
}) {
  const weight = new Map(skills.map((s) => [s.nodeId, s.weight]));
  const setWeight = (nodeId: string, w: number) =>
    onChange([
      ...skills.filter((s) => s.nodeId !== nodeId),
      ...(w > 0 ? [{ nodeId, weight: w }] : []),
    ]);

  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-medium">Skills (3 core, 2 useful, 1 a plus)</legend>
      <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {nodes.map((n) => (
          <label key={n.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="truncate">{n.name}</span>
            <select
              className={`${FIELD} w-24`}
              value={weight.get(n.id) ?? 0}
              onChange={(e) => setWeight(n.id, Number(e.target.value))}
            >
              <option value={0}>-</option>
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
            </select>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
