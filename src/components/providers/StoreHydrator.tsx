'use client';

import { clearSittings } from '@/lib/grader/sitting';
import { clearStoredAnswers } from '@/components/prove/useStoredState';
import { clearPlayStored } from '@/components/play/stored';
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useSession } from 'next-auth/react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore } from '@/store/progressStore';
import { useSkillStore } from '@/store/skillStore';
import { useQuestStore } from '@/store/questStore';
import { useOnboardingStore } from '@/store/onboardingStore';

/**
 * Server hydration for the stores that mirror the database, plus account
 * scoping for the onboarding draft.
 *
 * Content is public, so it loads immediately. Progress and the skill tree are
 * per-user: they hydrate with the signed-in user's id (which also clears any
 * local state left behind by a previous account on this browser), and are
 * cleared on sign-out.
 */
export function StoreHydrator() {
  const { data: session, status } = useSession();
  const userId = session?.user?.id ?? null;
  const queryClient = useQueryClient();
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    void useContentStore.getState().hydrate();
  }, []);

  useEffect(() => {
    // Cached queries belong to the account that fetched them.
    if (lastUserId.current && lastUserId.current !== userId) queryClient.clear();
    if (userId) lastUserId.current = userId;

    if (status === 'authenticated' && userId) {
      void useProgressStore.getState().hydrate(userId);
      // Always re-read: the tree carries this account's state on every node.
      void useSkillStore.getState().load(userId);
      void useQuestStore.getState().load(userId);
      useOnboardingStore.getState().claim(userId);
    } else if (status === 'unauthenticated') {
      useProgressStore.getState().clear();
      useSkillStore.getState().clear();
      useQuestStore.getState().clear();
      useOnboardingStore.getState().reset();
      queryClient.clear();
      clearStoredAnswers();
      clearPlayStored();
      // A draft left by the account that signed out must not greet the next one.
      useOnboardingStore.getState().reset();
      clearSittings();
    }
  }, [status, userId, queryClient]);

  return null;
}
