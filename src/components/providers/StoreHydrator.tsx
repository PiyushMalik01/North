'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore } from '@/store/progressStore';
import { useOnboardingStore } from '@/store/onboardingStore';

/**
 * Server hydration for the stores that mirror the database, plus account
 * scoping for the onboarding draft.
 *
 * Content is public, so it loads immediately. Progress is per-user: it hydrates
 * with the signed-in user's id (which also clears any local state left behind
 * by a previous account on this browser), and is cleared on sign-out.
 */
export function StoreHydrator() {
  const { data: session, status } = useSession();
  const userId = session?.user?.id ?? null;

  useEffect(() => {
    void useContentStore.getState().hydrate();
  }, []);

  useEffect(() => {
    if (status === 'authenticated' && userId) {
      void useProgressStore.getState().hydrate(userId);
      useOnboardingStore.getState().claim(userId);
    } else if (status === 'unauthenticated') {
      useProgressStore.getState().clear();
      useOnboardingStore.getState().reset();
    }
  }, [status, userId]);

  return null;
}
