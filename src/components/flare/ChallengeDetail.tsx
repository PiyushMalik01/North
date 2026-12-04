'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { ArrowLeft, Building2, Gift } from 'lucide-react';
import { Page } from '@/components/app/ui/Page';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import { PerchError, describe, useLoad } from '@/components/perch/api';
import { LoadFailed, Skeleton } from '@/components/perch/parts';
import { ROUTES } from '@/constants';
import { EntryForm } from './EntryForm';
import { Entries } from './Entries';
import { STATE_LABEL, phaseText, when, type ChallengeFull } from './challengeTypes';

const BACK = 'mb-4 inline-flex min-h-10 items-center gap-1.5 self-start text-[13px] font-bold text-[var(--ink-2)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]';

/**
 * One challenge. The page keys this by slug, so moving between two challenges starts from
 * nothing (no entries, form values or half-finished write carry over).
 */
export function ChallengeDetail({ slug }: { slug: string }) {
  const { data: session } = useSession();
  const { data: c, error, reload } = useLoad<ChallengeFull>(`/api/challenges/${encodeURIComponent(slug)}`);
  const me = session?.user?.id ?? null;

  if (error && !c) {
    const gone = error instanceof PerchError && error.status === 404;
    return (
      <Page>
        <Link href={ROUTES.FLARE_CHALLENGES} className={BACK}><ArrowLeft size={14} aria-hidden /> All challenges</Link>
        <LoadFailed text={gone ? 'This challenge does not exist, or you cannot see it.' : describe(error, 'load this challenge')} onRetry={gone ? () => window.location.assign(ROUTES.FLARE_CHALLENGES) : reload} />
      </Page>
    );
  }
  if (!c) {
    return (
      <Page>
        <Skeleton rows={4} />
      </Page>
    );
  }

  const mine = c.submissions.find((s) => s.author.id === me) ?? null;
  return (
    <Page>
      <Link href={ROUTES.FLARE_CHALLENGES} className={BACK}><ArrowLeft size={14} aria-hidden /> All challenges</Link>
      <header className="mb-5 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Chip variant="ink">{STATE_LABEL[c.state]}</Chip>
          {c.college && <Chip icon={Building2}>{c.college.name}</Chip>}
        </div>
        <h1 className="mt-2 break-words text-[26px] font-extrabold leading-[1.12] tracking-[-0.02em] text-[var(--ink)] sm:text-[30px]">{c.title}</h1>
        {c.sponsor && <p className="mt-1 break-words text-[13px] font-semibold text-[var(--ink-3)]">Sponsored by {c.sponsor}</p>}
      </header>

      <div className="flex flex-col gap-3.5">
        <Panel tone="white" radius={24}>
          <PanelTitle className="text-[var(--ink)]">The brief</PanelTitle>
          <p className="mt-2 whitespace-pre-line break-words text-[13.5px] leading-[1.6] text-[var(--ink-2)]">{c.brief}</p>
          <dl className="mt-4 grid gap-x-6 gap-y-2 text-[12.5px] sm:grid-cols-2">
            <div><dt className="font-bold text-[var(--ink-3)]">Opens</dt><dd className="text-[var(--ink)]">{when(c.opensAt)}</dd></div>
            <div><dt className="font-bold text-[var(--ink-3)]">Closes</dt><dd className="text-[var(--ink)]">{when(c.closesAt)}</dd></div>
            {c.prize && (
              <div className="sm:col-span-2">
                <dt className="font-bold text-[var(--ink-3)]">Prize</dt>
                <dd className="flex items-start gap-1.5 break-words text-[var(--ink)]"><Gift size={13} className="mt-0.5 shrink-0" aria-hidden /> {c.prize}</dd>
              </div>
            )}
          </dl>
        </Panel>

        <p className="rounded-[18px] bg-[var(--panel-2)] px-4 py-3 text-[13px] leading-[1.55] text-[var(--ink-2)]" data-testid="phase">{phaseText(c)}</p>

        {c.state === 'open' && !c.isPoster && (
          c.canEnter ? (
            <EntryForm slug={c.slug} mine={mine} onSaved={reload} />
          ) : (
            <p className="rounded-[18px] bg-[var(--panel-2)] px-4 py-3 text-[13px] text-[var(--ink-2)]">Only verified members of {c.college?.name ?? 'this college'} can enter.</p>
          )
        )}
        <Entries c={c} me={me} onChanged={reload} />
      </div>
    </Page>
  );
}
