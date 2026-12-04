'use client';

import Link from 'next/link';
import { Swords } from 'lucide-react';
import { ROUTES } from '@/constants';
import { useStartSitting } from '@/lib/assessments/client';
import { bossRow } from '@/lib/assessments/sitting';
import type { BossEntry } from '@/lib/assessments/types';
import { START_BUTTON } from '@/components/mock/StartControl';

/** The boss row of one branch, between its meter and its skills. The text and the one button come from the server's entry. */
export function BranchBoss({ entry, onChanged }: { entry: BossEntry; onChanged: () => void }) {
  const { start, busy, error } = useStartSitting(onChanged);
  const row = bossRow(entry);
  const name = `the ${entry.branch.name} boss`;
  const from = `?branch=${encodeURIComponent(entry.branch.slug)}&tree=${encodeURIComponent(entry.tree)}`;

  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[14px] bg-[var(--panel-2)] px-3 py-2.5">
      <Swords size={15} strokeWidth={2.2} className="shrink-0 text-[var(--ink-2)]" aria-hidden />
      <p className="min-w-0 flex-1 basis-40 break-words text-[12.5px] font-semibold leading-[1.45] text-[var(--ink)]">
        {row.text}
      </p>
      {row.action === 'resume' && entry.attemptId ? (
        <Link
          href={`${ROUTES.CHART_MOCK_ATTEMPT}/${encodeURIComponent(entry.attemptId)}${from}`}
          aria-label={`Resume ${name}`}
          className={START_BUTTON}
        >
          Resume
        </Link>
      ) : (
        row.action === 'start' && (
          <button
            type="button"
            disabled={busy}
            aria-label={`Start ${name}`}
            onClick={() => void start('/api/boss', { branch: entry.branch.slug }, from)}
            className={START_BUTTON}
          >
            {busy ? 'Starting' : 'Start'}
          </button>
        )
      )}
      {error && (
        <p role="alert" className="basis-full text-[12px] font-semibold leading-[1.45] text-[var(--ink)]">
          {error}
        </p>
      )}
    </div>
  );
}
