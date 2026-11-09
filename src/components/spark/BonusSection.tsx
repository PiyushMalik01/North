'use client';

import { useState } from 'react';
import { Code2, ExternalLink, GitPullRequest, Rocket, Trophy, type LucideIcon } from 'lucide-react';
import { Section } from '@/components/app/ui/Page';
import { PASTEL, type PastelKey } from '@/components/app/ui/palette';
import { BONUS_XP, type BonusCategory } from '@/lib/quests/rules';
import { useMySubmissions } from '@/lib/quests/hooks';
import { CATEGORY_LABEL, type SubmissionDTO } from '@/lib/quests/types';
import { cn } from '@/lib/utils';
import { ProofDialog } from './ProofDialog';

const BONUSES: {
  category: BonusCategory;
  title: string;
  body: string;
  hint: string;
  icon: LucideIcon;
  hue: PastelKey;
}[] = [
  {
    category: 'OPEN_SOURCE',
    title: 'Open-source contribution',
    body: 'A pull request merged into someone else’s project.',
    hint: 'Link the merged pull request. Your own repositories do not count here; use "Shipped project" for those.',
    icon: GitPullRequest,
    hue: 'blue',
  },
  {
    category: 'GSSOC',
    title: 'GSSoC contributor',
    body: 'Selected for GirlScript Summer of Code.',
    hint: 'Link your contributor profile or the selection announcement, and give your GitHub handle.',
    icon: Code2,
    hue: 'purple',
  },
  {
    category: 'HACKATHON',
    title: 'Hackathon win',
    body: 'A win or podium finish at a hackathon.',
    hint: 'Link the results page or your project page that shows the placement, and say what you built.',
    icon: Trophy,
    hue: 'gold',
  },
  {
    category: 'PROJECT',
    title: 'Shipped project',
    body: 'Something live that people can use, with its code.',
    hint: 'Link the live project and put the repository in the description.',
    icon: Rocket,
    hue: 'mint',
  },
];

/** Bigger, one-off achievements outside North, each approved by a reviewer. */
export function BonusSection() {
  const [open, setOpen] = useState<BonusCategory | null>(null);
  const { data: mine = [] } = useMySubmissions();
  const active = BONUSES.find((b) => b.category === open);
  const bonusSubs = mine.filter((s) => s.category !== 'QUEST');

  return (
    <Section
      title="Bonus XP"
      hint="Real-world wins outside North. Submit the proof; a teacher or admin approves it, and each piece of work counts once."
    >
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {BONUSES.map((b) => (
          <li key={b.category}>
            <button
              type="button"
              onClick={() => setOpen(b.category)}
              className="group flex h-full w-full items-start gap-3 rounded-[20px] bg-[var(--panel)] p-4 text-left ring-1 ring-[var(--line)] transition-colors hover:bg-[var(--panel-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-[var(--ink)]"
                style={{ background: PASTEL[b.hue].fill }}
              >
                <b.icon size={18} strokeWidth={2} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-[14px] font-bold text-[var(--ink)]">{b.title}</span>
                  <span className="shrink-0 text-[12px] font-extrabold tabular-nums text-[var(--ink)]">
                    +{BONUS_XP[b.category]} xp
                  </span>
                </span>
                <span className="mt-0.5 block text-[12.5px] leading-[1.45] text-[var(--ink-2)]">
                  {b.body}
                </span>
                <span className="mt-2 inline-block text-[12px] font-bold text-[var(--ink)] underline-offset-4 group-hover:underline">
                  Submit proof
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {bonusSubs.length > 0 && (
        <div className="mt-5">
          <h3 className="text-[13.5px] font-bold text-[var(--ink)]">Your submissions</h3>
          <ul className="mt-2 overflow-hidden rounded-[20px] bg-[var(--panel)] ring-1 ring-[var(--line)]">
            {bonusSubs.map((s) => (
              <SubmissionRow key={s.id} s={s} />
            ))}
          </ul>
        </div>
      )}

      {active && (
        <ProofDialog
          open
          onOpenChange={(o) => !o && setOpen(null)}
          category={active.category}
          heading={active.title}
          hint={active.hint}
          xp={BONUS_XP[active.category]}
        />
      )}
    </Section>
  );
}

function SubmissionRow({ s }: { s: SubmissionDTO }) {
  const tone =
    s.status === 'APPROVED'
      ? 'bg-[var(--c-mint)] text-[var(--ink)]'
      : s.status === 'REJECTED'
        ? 'bg-[var(--danger-wash)] text-[var(--danger)]'
        : 'bg-[var(--panel-2)] text-[var(--ink)]';
  return (
    <li className="flex flex-col gap-1 border-t border-[var(--line)] px-4 py-3 first:border-t-0 sm:flex-row sm:items-center sm:gap-4">
      <div className="min-w-0 flex-1">
        <a
          href={s.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[13.5px] font-bold text-[var(--ink)] hover:underline"
        >
          {s.title}
          <ExternalLink size={12} strokeWidth={2.2} aria-hidden />
        </a>
        <p className="text-[12px] text-[var(--ink-2)]">
          {CATEGORY_LABEL[s.category]}
          {s.status === 'REJECTED' && s.reviewNote ? ` · Reviewer: ${s.reviewNote}` : ''}
        </p>
      </div>
      <span className={cn('w-fit shrink-0 rounded-full px-2.5 py-1 text-[11.5px] font-bold', tone)}>
        {s.status === 'APPROVED'
          ? `Approved · +${s.xpAwarded} xp`
          : s.status === 'REJECTED'
            ? 'Not approved'
            : 'In review'}
      </span>
    </li>
  );
}
