import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/app/AppShell';
import { MaintenanceNotice } from '@/components/platform/MaintenanceNotice';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getFlags, zoneForPath } from '@/lib/platform/flags';
import { MAINTENANCE_FLAG } from '@/lib/platform/flag-definitions';

/**
 * Unified internal shell for all zones: fixed left nav rail, polar canvas,
 * sticky topbar, and per-zone sub-tabs.
 *
 * This is also where the two server-side gates run, because it is the first
 * place that can both see the request path (via the header the proxy sets) and
 * reach the database:
 *
 *  - maintenance mode, which used to be a localStorage boolean that enforced
 *    nothing while its own admin card claimed "non-admin access is restricted";
 *  - per-zone feature flags, which used to only hide a nav tab while the route
 *    itself stayed reachable by typing the URL.
 *
 * Both let admins through, so the platform can be fixed while it is paused.
 */
export const dynamic = 'force-dynamic';

export default async function ZonesLayout({ children }: { children: React.ReactNode }) {
  const [session, flags, headerList] = await Promise.all([auth(), getFlags(), headers()]);

  const isAdmin = (session?.user as { role?: string } | undefined)?.role === 'ADMIN';
  const pathname = headerList.get('x-pathname') ?? '';

  if (flags[MAINTENANCE_FLAG] && !isAdmin) return <MaintenanceNotice />;

  const zone = zoneForPath(pathname);
  if (zone && flags[zone] === false && !isAdmin) redirect('/dashboard');

  // Read from the database, not the session token, so it is current the moment
  // onboarding finishes. /onboarding sits outside this layout, so no loop.
  const userId = session?.user?.id;
  if (userId && !isAdmin) {
    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      select: { onboardingCompleted: true },
    });
    if (!profile?.onboardingCompleted) redirect('/onboarding');
  }

  return <AppShell>{children}</AppShell>;
}
