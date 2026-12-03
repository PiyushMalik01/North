import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { PublicShell } from '@/components/profile-public/PublicShell';
import { ResumeView } from '@/components/profile-public/ResumeView';
import { currentUser } from '@/lib/api/guard';
import { readReport } from '@/lib/careers/report';
import { profileAddress } from '@/lib/careers/username';
import { ROUTES } from '@/constants';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Your resume - North', robots: { index: false } };

/** The signed-in learner's own resume, public profile or not. */
export default async function ResumePage() {
  const user = await currentUser();
  if (!user) redirect(ROUTES.LOGIN);
  const report = await readReport(user.id);
  if (!report) redirect(ROUTES.SETTINGS);
  const url = report.publicProfile && report.username ? profileAddress(report.username) : null;
  return (
    <PublicShell>
      <ResumeView report={report} url={url} />
    </PublicShell>
  );
}
