import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { fetchSkillTrees } from '@/lib/platform/sync';
import { PRIMARY_TREE_SLUG } from '@/lib/skills/primary';
import type { SkillTreeDTO } from '@/lib/skills/types';

/**
 * The skill trees, mirrored from the server.
 *
 * Nothing here is persisted and nothing is worked out in the browser. Each
 * node arrives with the state the server computed for the signed-in learner,
 * so the map shows the same thing on every device and cannot be edited by
 * hand. After any write that could move a node, call `refresh()`.
 *
 * The trees carry one account's state, so the store remembers whose they are.
 * A response is only kept if it is the newest request and still belongs to
 * the signed-in account; anything slower or older is dropped.
 */

/** Counts requests and sign-outs, so a late response can tell it is stale. */
let generation = 0;

interface SkillState {
  /** Which account `trees` belongs to. */
  ownerId: string | null;
  trees: SkillTreeDTO[];
  hydrated: boolean;
  /** True when the last fetch failed, so a screen can say so instead of
   *  showing an empty path as if it were the real one. */
  loadFailed: boolean;

  /** The skill track the map and the tests are showing; the primary tree until the learner picks another. */
  track: string;
  setTrack: (slug: string) => void;
  /** Load the trees for `userId`, dropping any that belong to someone else. */
  load: (userId: string) => Promise<void>;
  /** Re-read for the current account after a write. */
  refresh: () => Promise<void>;
  clear: () => void;
}

const EMPTY = { trees: [], hydrated: false, loadFailed: false };

export const useSkillStore = create<SkillState>()(
  devtools(
    (set, get) => {
      async function fetchFor(ownerId: string): Promise<void> {
        const mine = ++generation;
        const trees = await fetchSkillTrees();
        // A newer request, a sign-out or another account has taken over.
        if (mine !== generation || get().ownerId !== ownerId) return;
        if (!trees) {
          set({ loadFailed: true });
          return;
        }
        set({ trees, hydrated: true, loadFailed: false });
      }

      return {
        ownerId: null,
        ...EMPTY,
        track: PRIMARY_TREE_SLUG,
        setTrack: (track) => set({ track }),

        load: async (userId) => {
          if (get().ownerId !== userId) set({ ownerId: userId, ...EMPTY });
          await fetchFor(userId);
        },
        refresh: async () => {
          const { ownerId } = get();
          if (ownerId) await fetchFor(ownerId);
        },
        clear: () => {
          generation += 1;
          set({ ownerId: null, ...EMPTY });
        },
      };
    },
    { name: 'skills' }
  )
);

/**
 * The learner's main skill tree, or null until it has loaded. A subject tree
 * is never picked, so a college course cannot stand in for the skill path.
 */
export function primaryTree(trees: SkillTreeDTO[]): SkillTreeDTO | null {
  const skills = trees.filter((t) => t.kind === 'skill');
  return skills.find((t) => t.slug === PRIMARY_TREE_SLUG) ?? skills[0] ?? null;
}

/** The skill trees (never a subject tree), primary first. */
export function skillTrees(trees: SkillTreeDTO[]): SkillTreeDTO[] {
  const skills = trees.filter((t) => t.kind === 'skill');
  return [...skills].sort(
    (a, b) => Number(b.slug === PRIMARY_TREE_SLUG) - Number(a.slug === PRIMARY_TREE_SLUG)
  );
}

/** The track the learner picked, or the primary tree when that track is not there. */
export function activeTree(trees: SkillTreeDTO[], track: string): SkillTreeDTO | null {
  return skillTrees(trees).find((t) => t.slug === track) ?? primaryTree(trees);
}

/** The skill tree a node ref (id, or slug) is in: the primary tree first, then any other. */
export function treeOfNode(trees: SkillTreeDTO[], ref: string): SkillTreeDTO | null {
  const has = (t: SkillTreeDTO) => t.nodes.some((n) => n.id === ref || n.slug === ref);
  const primary = primaryTree(trees);
  if (primary && has(primary)) return primary;
  return skillTrees(trees).find(has) ?? primary;
}
