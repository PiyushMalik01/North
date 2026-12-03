import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FileText } from 'lucide-react';
import { PublicShell } from '@/components/profile-public/PublicShell';
import { ReportView } from '@/components/profile-public/ReportView';
import { readPublicReport } from '@/lib/careers/report';
import { USERNAME_RE } from '@/lib/careers/username';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ username: string }> };

async function load(params: Props['params']) {
  const { username } = await params;
  return USERNAME_RE.test(username) ? readPublicReport(username) : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const report = await load(params);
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
  const report = await load(params);
  if (!report) notFound();
  return (
    <PublicShell>
      <ReportView
        report={report}
        actions={
          <Link
            href={`/u/${report.username}/resume`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--panel-2)] px-4 text-[12.5px] font-bold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]"
          >
            <FileText size={14} aria-hidden /> Resume
          </Link>
        }
      />
    </PublicShell>
  );
}
