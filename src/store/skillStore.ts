import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { fetchSkillTrees } from '@/lib/platform/sync';
import type { SkillTreeDTO } from '@/lib/skills/types';

/**
 * The skill trees, mirrored from the server.
 *
 * Nothing here is persisted and nothing is worked out in the browser. Each
 * node arrives with the state the server computed for the signed-in learner,
 * so the map shows the same thing on every device and cannot be edited by
 * hand. After any write that could move a node, call `refresh()`.
 */

/** The tree every learner follows today. Subject trees join it later. */
export const PRIMARY_TREE_SLUG = 'web-development';

let loading: Promise<void> | null = null;

interface SkillState {
  trees: SkillTreeDTO[];
  hydrated: boolean;
  /** True when the last fetch failed, so a screen can say so instead of
   *  showing an empty path as if it were the real one. */
  loadFailed: boolean;

  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  clear: () => void;
}

export const useSkillStore = create<SkillState>()(
  devtools(
    (set, get) => {
      async function refresh(): Promise<void> {
        const trees = await fetchSkillTrees();
        if (!trees) {
          set({ loadFailed: true });
          return;
        }
        set({ trees, hydrated: true, loadFailed: false });
      }

      return {
        trees: [],
        hydrated: false,
        loadFailed: false,

        hydrate: async () => {
          if (get().hydrated) return;
          loading ??= refresh().finally(() => {
            loading = null;
          });
          await loading;
        },
        refresh,
        clear: () => set({ trees: [], hydrated: false, loadFailed: false }),
      };
    },
    { name: 'skills' }
  )
);

/** The learner's main tree, or null until it has loaded. */
export function primaryTree(trees: SkillTreeDTO[]): SkillTreeDTO | null {
  return trees.find((t) => t.slug === PRIMARY_TREE_SLUG) ?? trees[0] ?? null;
}
