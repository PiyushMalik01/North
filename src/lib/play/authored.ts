import { notFound } from '@/lib/api/errors';
import { shuffle } from '@/lib/assessments/scoring';
import type { Candidate, Learner } from '@/lib/play/cards';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';

/** Helpers shared by the authored kinds (the items in `src/lib/play/items`). */

/** The skill an item that has none of its own belongs to. Item skills are slugs in the primary skill tree. */
export const POOL_SKILL = 'js-modern';

/**
 * Items whose skill node is open, in progress or done for the learner. A locked
 * node gives nothing, so a learner never meets a card ahead of the path.
 */
export async function openCandidates(
  items: readonly { key: string; skill: string }[],
  learner: Learner
): Promise<Candidate[]> {
  const nodes = await learner.openNodes();
  return items.flatMap((item) => {
    const mine = nodes.filter((n) => n.slug === item.skill && n.treeSlug === PRIMARY_TREE_SLUG);
    const node = learner.skillId ? mine.find((n) => n.id === learner.skillId) : mine[0];
    return node ? [{ ref: item.key, skillId: node.id }] : [];
  });
}

/** Finds an item by its ref; a ref that no longer exists is a 404. */
export function finder<T extends { key: string }>(items: readonly T[]) {
  const byKey = new Map(items.map((i) => [i.key, i]));
  return (ref: string): T => {
    const item = byKey.get(ref);
    if (!item) throw notFound('Item not found');
    return item;
  };
}

/** At least 75 percent right. A line left unanswered was counted wrong by the caller. */
export const passesRound = (right: number, total: number) => total > 0 && right * 4 >= total * 3;

/** `size` entries: half from `yes`, half from `no`, shuffled, all driven by `random`. */
export function balancedSample<T>(
  yes: readonly T[],
  no: readonly T[],
  size: number,
  random: () => number
): T[] {
  const extra = size % 2 === 1 && random() < 0.5 ? 1 : 0;
  const nYes = Math.min(yes.length, Math.floor(size / 2) + extra);
  const picked = [...shuffle(yes, random).slice(0, nYes), ...shuffle(no, random).slice(0, size - nYes)];
  return shuffle(picked, random);
}
