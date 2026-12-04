import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, ShieldAlert, ShieldX } from 'lucide-react';
import { PublicShell } from '@/components/profile-public/PublicShell';
import { verifyCredential } from '@/lib/credentials/verify';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Verify a credential - North',
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

interface Doc {
  validFrom?: string;
  credentialSubject?: {
    id?: string;
    name?: string;
    achievement?: { name?: string; description?: string; criteria?: { narrative?: string } };
    result?: { value?: string }[];
  };
}

const date = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    : 'unknown date';

/** Anyone with the link checks a North credential here: the signature, then whether it was withdrawn. */
export default async function VerifyCredentialPage({ params }: Props) {
  const id = (await params).id.slice(0, 64);
  const found = await verifyCredential(id);
  if (!found) notFound();
  const doc = found.document as Doc;
  const v = found.verification;
  const subject = doc.credentialSubject ?? {};
  const state = !v.signatureValid ? 'bad' : v.revoked ? 'revoked' : 'good';
  const Icon = state === 'good' ? BadgeCheck : state === 'revoked' ? ShieldAlert : ShieldX;

  return (
    <PublicShell>
      <article className="mx-auto w-full max-w-[720px] rounded-[22px] bg-[var(--panel)] p-6 sm:p-8">
        <div
          role="status"
          className={cn(
            'flex items-start gap-3 rounded-2xl p-4',
            state === 'good'
              ? 'bg-[var(--panel-2)]'
              : 'bg-[color-mix(in_srgb,var(--destructive)_12%,transparent)]'
          )}
        >
          <Icon size={22} aria-hidden className="mt-0.5 shrink-0" />
          <div>
            <p className="text-[15px] font-bold">
              {state === 'good'
                ? 'Valid credential'
                : state === 'revoked'
                  ? 'This credential was withdrawn'
                  : 'Signature does not match'}
            </p>
            <p className="mt-0.5 text-[13px] text-[var(--ink-2)]">
              {state === 'good'
                ? 'The signature matches North’s published key and it has not been withdrawn.'
                : state === 'revoked'
                  ? `Withdrawn on ${date(v.revokedAt ?? undefined)}${v.revokeReason ? `: ${v.revokeReason}` : ''}.`
                  : 'The stored document no longer matches its signature. Do not rely on it.'}
            </p>
          </div>
        </div>

        <h1 className="mt-6 text-[24px] font-extrabold tracking-[-0.02em]">
          {subject.achievement?.name ?? 'Skill credential'}
        </h1>
        <p className="mt-1 text-[14px] text-[var(--ink-2)]">
          Awarded to{' '}
          {subject.id ? (
            <Link
              href={subject.id.replace(/^https?:\/\/[^/]+/, '')}
              className="font-semibold text-[var(--ink)] underline underline-offset-2"
            >
              {subject.name}
            </Link>
          ) : (
            <span className="font-semibold text-[var(--ink)]">{subject.name}</span>
          )}{' '}
          on {date(doc.validFrom)}, with a score of {subject.result?.[0]?.value ?? 'n/a'}.
        </p>
        {subject.achievement?.description && (
          <p className="mt-4 text-[14px] leading-[1.6]">{subject.achievement.description}</p>
        )}
        {subject.achievement?.criteria?.narrative && (
          <p className="mt-3 text-[13px] leading-[1.6] text-[var(--ink-2)]">
            How it is earned: {subject.achievement.criteria.narrative}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-2 text-[12.5px]">
          <Link
            prefetch={false}
            href={`/api/credentials/${id}`}
            className="rounded-full bg-[var(--panel-2)] px-4 py-2 font-bold"
          >
            Signed document (JSON)
          </Link>
          <Link
            prefetch={false}
            href="/api/credentials/issuer"
            className="rounded-full bg-[var(--panel-2)] px-4 py-2 font-bold"
          >
            North’s public keys
          </Link>
        </div>
        <p className="mt-4 text-[11.5px] leading-[1.6] text-[var(--ink-3)]">
          Format: W3C Verifiable Credential 2.0 as an Open Badges 3.0 credential, signed with
          Ed25519 (Data Integrity, eddsa-jcs-2022).
        </p>
      </article>
    </PublicShell>
  );
}
