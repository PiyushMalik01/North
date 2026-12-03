import { prisma } from '@/lib/prisma';

interface GateSession {
  user?: { id?: string; role?: string } | null;
}

/**
 * True when this request may see the signed-in app: the learner finished
 * onboarding, or is an admin, or is not signed in (the proxy handles that).
 * Read from the database so it is current the moment onboarding finishes.
 * Fails open on a read error, like `getFlags`: a database blip must not take
 * every page down.
 */
export async function isOnboarded(session: GateSession | null): Promise<boolean> {
  const id = session?.user?.id;
  if (!id || session?.user?.role === 'ADMIN') return true;
  try {
    const profile = await prisma.userProfile.findUnique({
      where: { userId: id },
      select: { onboardingCompleted: true },
    });
    return profile?.onboardingCompleted === true;
  } catch (err) {
    console.error('[onboarding] gate read failed, letting the request through', err);
    return true;
  }
}
