import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FileText } from 'lucide-react';
import { PublicShell } from '@/components/profile-public/PublicShell';
import { ReportView } from '@/components/profile-public/ReportView';
import { readReportByUsername } from '@/lib/careers/report';
import { proofOfWork } from '@/lib/challenges/read';
import { USERNAME_RE } from '@/lib/careers/username';
import { CredentialList } from '@/components/credentials/CredentialList';
import { ProfileQr } from '@/components/profile-public/ProfileQr';
import { siteUrl } from '@/lib/site-url';
import { syncCredentials } from '@/lib/credentials/issue';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ username: string }> };

async function load(params: Props['params']) {
  const { username } = await params;
  const found = USERNAME_RE.test(username) ? await readReportByUsername(username) : null;
  return found?.report.publicProfile ? found : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const report = (await load(params))?.report;
  if (!report) return { title: 'Profile not found - North', robots: { index: false } };
  return {
    title: `${report.name} - North`,
    description: `${report.skills.length} skills proven by test on North.`,
    // Sharing a link is consent to the link, not to search engines.
    robots: { index: false, follow: false },
  };
}

/** A learner's public profile. 404 unless they switched it on. */
export default async function PublicProfilePage({ params }: Props) {
  const found = await load(params);
  if (!found) notFound();
  const { report } = found;
  // A stranger sees accepted work on platform challenges only; college challenges stay with the college.
  const proofs = await proofOfWork(found.userId, null);
  // Owed credentials are issued on first view, so a pass shows here without a visit to settings.
  await syncCredentials(found.userId);
  const credentials = await prisma.credential.findMany({
    where: { userId: found.userId, revokedAt: null },
    orderBy: { issuedAt: 'desc' },
    select: { id: true, scorePercent: true, issuedAt: true, skill: { select: { name: true } } },
  });
  return (
    <PublicShell>
      <ReportView
        report={report}
        challenges={proofs.map((p) => ({
          title: p.title,
          slug: p.slug,
          winner: p.winner,
          at: p.reviewedAt?.toISOString() ?? '',
        }))}
        actions={
          <Link
            href={`/u/${report.username}/resume`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-4 text-[12.5px] font-bold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
          >
            <FileText size={14} aria-hidden /> Resume
          </Link>
        }
      />
      <CredentialList
        items={credentials.map((c) => ({
          id: c.id,
          skillName: c.skill.name,
          scorePercent: c.scorePercent,
          issuedAt: c.issuedAt.toISOString(),
        }))}
      />
      <ProfileQr url={`${siteUrl()}/u/${report.username}`} />
    </PublicShell>
  );
}
