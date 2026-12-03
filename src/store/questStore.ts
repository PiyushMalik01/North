import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { claimQuestReward, fetchQuests } from '@/lib/platform/sync';
import { useProgressStore } from '@/store/progressStore';
import type { QuestDTO } from '@/lib/quests/rules';

/**
 * The quests, mirrored from the server. Progress is counted there from what the
 * learner did, so nothing is persisted or worked out in the browser. Like the
 * skill tree, a response is dropped if the account changed while it was in
 * flight.
 */

let generation = 0;

interface QuestStoreState {
  ownerId: string | null;
  quests: QuestDTO[];
  hydrated: boolean;
  loadFailed: boolean;
  /** The quest being claimed right now, if any. */
  claiming: string | null;

  load: (userId: string) => Promise<void>;
  /** Re-read for the current account, e.g. after a lesson was ticked. */
  refresh: () => Promise<void>;
  claim: (key: string) => Promise<void>;
  clear: () => void;
}

const EMPTY = { quests: [], hydrated: false, loadFailed: false, claiming: null };

export const useQuestStore = create<QuestStoreState>()(
  devtools(
    (set, get) => {
      async function fetchFor(ownerId: string): Promise<void> {
        const mine = ++generation;
        const quests = await fetchQuests();
        if (mine !== generation || get().ownerId !== ownerId) return;
        set(quests ? { quests, hydrated: true, loadFailed: false } : { loadFailed: true });
      }

      return {
        ownerId: null,
        ...EMPTY,

        load: async (userId) => {
          if (get().ownerId !== userId) set({ ownerId: userId, ...EMPTY });
          await fetchFor(userId);
        },
        refresh: async () => {
          const { ownerId } = get();
          if (ownerId) await fetchFor(ownerId);
        },
        claim: async (key) => {
          const { ownerId, claiming } = get();
          if (!ownerId || claiming) return;
          set({ claiming: key });
          const progress = await claimQuestReward(key);
          if (get().ownerId === ownerId) {
            // Top bar XP updates the way every other reward does.
            if (progress) useProgressStore.getState().absorb(progress);
            set({ claiming: null });
            // A 409 means the server disagrees with what is on screen, so re-read either way.
            await fetchFor(ownerId);
          }
        },
        clear: () => {
          generation += 1;
          set({ ownerId: null, ...EMPTY });
        },
      };
    },
    { name: 'quests' }
  )
);
