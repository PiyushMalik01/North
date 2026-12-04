'use client';

import { useSession } from 'next-auth/react';
import { useAppearance } from '@/lib/theme/useAppearance';

/** Keeps <html> in step with the learner's saved theme and accent. Renders nothing. */
export function AppAppearance() {
  // Public skill pages share this shell: a visitor has no saved look to ask for.
  const { data: session } = useSession();
  return session?.user ? <Apply /> : null;
}

function Apply() {
  useAppearance();
  return null;
}
