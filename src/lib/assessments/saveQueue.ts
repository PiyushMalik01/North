import type { SectionKind } from '@/lib/assessments/types';

export type Choices = (number | null)[];
/** The newest unsaved choices of each section. A job stays here until the server has taken it. */
export type SaveQueue = Partial<Record<SectionKind, Choices>>;

/** A newer set of choices for a section replaces the older one that never got through. */
export const queueSave = (q: SaveQueue, kind: SectionKind, answers: Choices): SaveQueue => ({ ...q, [kind]: answers });

/** Forget what is waiting for these sections: they were handed in, so a save for them is moot. */
export function dropKinds(q: SaveQueue, kinds: SectionKind[]): SaveQueue {
  const rest = { ...q };
  for (const k of kinds) delete rest[k];
  return rest;
}

export function takeNext(q: SaveQueue): { kind: SectionKind; answers: Choices; rest: SaveQueue } | null {
  const kind = (Object.keys(q) as SectionKind[]).find((k) => q[k]);
  const answers = kind && q[kind];
  return kind && answers ? { kind, answers, rest: dropKinds(q, [kind]) } : null;
}

/** Put a job that failed back, unless the learner has changed that section since (the newer one wins). */
export const requeue = (q: SaveQueue, kind: SectionKind, answers: Choices): SaveQueue =>
  q[kind] ? q : { ...q, [kind]: answers };

/** Wait before retry number `failures` (1 is the first failure): 2 s, 4 s, 8 s, then every 8 s. */
export const backoffMs = (failures: number): number => Math.min(8000, 2000 * 2 ** Math.max(0, failures - 1));
