'use client';

import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import { ROUTES } from '@/constants';
import { describe, useLoad } from '@/components/perch/api';
import { LoadFailed, Skeleton } from '@/components/perch/parts';

interface Proof {
  title: string;
  slug: string;
  winner: boolean;
  reviewedAt: string;
  college: { name: string } | null;
}

const day = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** Accepted challenge work: each entry is dated by the day its poster accepted it. */
export function ProofPanel() {
  const { data, error, reload } = useLoad<{ proofs: Proof[] }>('/api/challenges/proofs');
  return (
    <Panel tone="white" radius={24}>
      <PanelTitle className="text-[var(--ink)]">Proof of work</PanelTitle>
      <p className="mt-1 text-[12px] text-[var(--ink-3)]">Challenge entries a poster accepted, with the day they did.</p>
      <div className="mt-3">
        {error && !data ? (
          <LoadFailed text={describe(error, 'load your proof of work')} onRetry={reload} />
        ) : !data ? (
          <Skeleton rows={2} />
        ) : data.proofs.length === 0 ? (
          <p className="text-[13px] text-[var(--ink-2)]">
            Nothing yet. Enter a <Link href={ROUTES.FLARE_CHALLENGES} className="font-semibold text-[var(--ink)] underline underline-offset-2">challenge</Link>; when a poster accepts your work it is listed here.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {data.proofs.map((p) => (
              <li key={p.slug} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[16px] bg-[var(--panel-2)] px-4 py-3">
                <Link href={`${ROUTES.FLARE_CHALLENGES}/${p.slug}`} className="min-w-0 break-words text-[13.5px] font-semibold text-[var(--ink)] hover:underline focus-visible:outline-2 focus-visible:outline-[var(--ink)]">
                  {p.title}
                </Link>
                <span className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--ink-3)]">
                  {p.winner && <Chip variant="solid" hue="gold" icon={Trophy}>Winner</Chip>}
                  {p.college && <span>{p.college.name}</span>}
                  <span>{day(p.reviewedAt)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
