import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { isOnboarded } from '@/lib/onboarding/gate';
import { ROUTES } from '@/constants';

/**
 * Learner pages under `(platform)` that sit outside `(zones)`. Kept in their
 * own group so the prerendered `/skills` catalogue stays static.
 */
export const dynamic = 'force-dynamic';

export default async function GatedLayout({ children }: { children: React.ReactNode }) {
  if (!(await isOnboarded(await auth()))) redirect(ROUTES.ONBOARDING);
  return children;
}
