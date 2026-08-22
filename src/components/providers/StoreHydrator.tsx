'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useContentStore } from '@/store/contentStore';
import { useProgressStore } from '@/store/progressStore';

/**
 * Server hydration for the two stores that mirror the database.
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
    } else if (status === 'unauthenticated') {
      useProgressStore.getState().clear();
    }
  }, [status, userId]);

  return null;
}
