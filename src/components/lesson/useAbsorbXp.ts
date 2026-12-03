'use client';

import { useSession } from 'next-auth/react';
import { useProgressStore } from '@/store/progressStore';
import { useQuestStore } from '@/store/questStore';

/**
 * Hands a paid answer's fresh XP snapshot to the progress store. XP belongs to
 * whoever asked, so it is only kept if they are still the signed-in learner.
 */
export function useAbsorbXp() {
  const userId = useSession().data?.user?.id ?? null;
  return (progress?: Parameters<ReturnType<typeof useProgressStore.getState>['absorb']>[0]) => {
    const store = useProgressStore.getState();
    if (!progress || !userId || store.ownerId !== userId) return;
    store.absorb(progress);
    void useQuestStore.getState().refresh();
  };
}
