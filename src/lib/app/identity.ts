'use client';

import { useSession } from 'next-auth/react';
import { useOnboardingStore } from '@/store/onboardingStore';

export interface Identity {
  /** Display name, or an empty string when we genuinely do not know it. */
  name: string;
  /** Safe to greet with — falls back to "there" rather than inventing a name. */
  greetName: string;
  initial: string;
  signedIn: boolean;
}

/**
 * Who the app thinks you are.
 *
 * The session wins, then whatever you typed during onboarding. It never falls
 * back to a hardcoded person: the dashboard used to greet every visitor as
 * "Piyush" because the mock player was the last resort.
 */
export function useIdentity(): Identity {
  const { data: session, status } = useSession();
  const onboardingName = useOnboardingStore((s) => s.data.name);

  const sessionName = session?.user?.name?.trim() || session?.user?.email?.split('@')[0] || '';
  const name = sessionName || onboardingName.trim();

  return {
    name,
    greetName: name || 'there',
    initial: (name[0] ?? 'N').toUpperCase(),
    signedIn: status === 'authenticated',
  };
}

/** Time-of-day greeting. Rendered client-side only, so it never mismatches SSR. */
export function greetingFor(date = new Date()): string {
  const h = date.getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
