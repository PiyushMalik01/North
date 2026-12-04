'use client';

import { Check } from 'lucide-react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { Stat } from '@/components/app/ui/Stat';
import { Chip } from '@/components/app/ui/Chip';
import { useToday } from '@/components/play/useToday';
import { SHARP_MEMORY_NODES } from '@/lib/play/rules';
import type { Title } from '@/lib/play/types';

/** What to do to earn a title, matching `titlesOf` in `src/lib/play/rules.ts`. */
function howToEarn(id: string): string {
  if (id === 'first-proof') return 'Prove any one skill.';
  if (id === 'sharp-memory') {
    return `Prove at least ${SHARP_MEMORY_NODES} skills, keep none of them dim, and recall each one correctly twice in a row in Echoes.`;
  }
  return 'Prove every skill in this branch.';
}

/** Aura and titles, read from today's play summary. A failed read here never touches the rest of halo. */
export function AuraPanel() {
  const { today, failed, retry } = useToday();

  return (
    <Panel as="section" padded={false} className="p-5">
      <PanelTitle>Aura and titles</PanelTitle>

      <div className="mt-3">
        <div role="group" aria-label="Aura">
          <Stat on="theme" value={today ? today.aura : '-'} label="Aura" />
        </div>
        <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ink-2)]">
          {today && today.aura === 0
            ? 'Aura starts when you prove your first skill. It then grows with every skill you prove and with how well you remember it.'
            : 'Aura grows with every skill you prove and with how well you remember it. A skill that has gone dim counts for half.'}
        </p>
      </div>

      {failed && (
        <div role="alert" className="mt-3 flex flex-wrap items-center gap-3">
          <p className="text-[13px] font-semibold text-[var(--ink)]">Could not load your Aura and titles.</p>
          <button
            type="button"
            onClick={retry}
            className="rounded-full bg-[var(--active)] px-4 py-2 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]"
          >
            Try again
          </button>
        </div>
      )}
      {!today && !failed && (
        <p role="status" className="mt-3 text-[12.5px] text-[var(--ink-2)]">
          Loading your titles.
        </p>
      )}

      {today && (
        <ul className="mt-4 flex flex-col gap-2.5">
          {today.titles.map((t) => (
            <TitleRow key={t.id} title={t} />
          ))}
        </ul>
      )}
    </Panel>
  );
}

function TitleRow({ title }: { title: Title }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 rounded-[14px] bg-[var(--panel-2)] p-3">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold text-[var(--ink)]">{title.name}</p>
        {!title.earned && (
          <p className="mt-0.5 text-[12px] leading-[1.45] text-[var(--ink-2)]">
            To earn it: {howToEarn(title.id)}
          </p>
        )}
      </div>
      {title.earned ? (
        <Chip variant="solid" hue="mint" icon={Check}>
          Earned
        </Chip>
      ) : (
        <Chip>Not yet</Chip>
      )}
    </li>
  );
}
