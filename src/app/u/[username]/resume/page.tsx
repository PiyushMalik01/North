import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicShell } from '@/components/profile-public/PublicShell';
import { ResumeView } from '@/components/profile-public/ResumeView';
import { readPublicReport } from '@/lib/careers/report';
import { USERNAME_RE, profileAddress } from '@/lib/careers/username';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Resume - North',
  robots: { index: false, follow: false },
};

export default async function PublicResumePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const report = USERNAME_RE.test(username) ? await readPublicReport(username) : null;
  if (!report) notFound();
  return (
    <PublicShell>
      <ResumeView report={report} url={profileAddress(report.username as string)} />
    </PublicShell>
  );
}
