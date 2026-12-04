'use client';

import { useAppearance } from '@/lib/theme/useAppearance';

/** Keeps <html> in step with the learner's saved theme and accent. Renders nothing. */
export function AppAppearance() {
  useAppearance();
  return null;
}
