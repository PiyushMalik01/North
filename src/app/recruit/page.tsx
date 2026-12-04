import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PublicShell } from '@/components/profile-public/PublicShell';
import { RecruitSearch } from '@/components/profile-public/RecruitSearch';
import { currentUser } from '@/lib/api/guard';
import { ROUTES } from '@/constants';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Find learners - North', robots: { index: false } };

/**
 * Recruiter search. Outside the learner app on purpose: recruiters do not go
 * through student onboarding. The API checks the role again.
 */
export default async function RecruitPage() {
  const user = await currentUser();
  if (!user) redirect(ROUTES.LOGIN);
  if (user.role !== 'RECRUITER' && user.role !== 'ADMIN') redirect(ROUTES.DASHBOARD);
  return (
    <PublicShell>
      <RecruitSearch />
    </PublicShell>
  );
}
