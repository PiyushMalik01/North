import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import type { YearValue } from '@/types';

export const metadata = {
  title: 'Welcome to North',
  description: 'Set up your learning profile',
};

export const dynamic = 'force-dynamic';

const YEAR_VALUES: Record<number, YearValue> = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 5: 'grad' };

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string }>;
}) {
  const [session, { step }] = await Promise.all([auth(), searchParams]);
  const user = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { name: true, college: true, year: true, profile: { select: { onboardingCompleted: true } } },
      })
    : null;

  return (
    <OnboardingWizard
      known={
        user
          ? { name: user.name ?? '', college: user.college ?? '', year: YEAR_VALUES[user.year ?? 0] ?? null }
          : undefined
      }
      // A retake may jump to a step; a new learner may not skip name and college.
      startAt={user?.profile?.onboardingCompleted ? step : undefined}
    />
  );
}
