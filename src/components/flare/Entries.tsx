'use client';

import { useRef, useState } from 'react';
import { Panel, PanelTitle } from '@/components/app/ui/Panel';
import { ConfirmDialog, type Confirm } from '@/components/perch/ConfirmDialog';
import { BTN_SOLID, ErrorLine } from '@/components/perch/parts';
import { useWrite } from '@/components/perch/api';
import { EntryRow } from './EntryRow';
import type { ChallengeFull } from './challengeTypes';

interface Props {
  c: ChallengeFull;
  me: string | null;
  onChanged: () => void;
}

/** Entries by phase: yours while open, the field during judging, the accepted work once closed. */
export function Entries({ c, me, onChanged }: Props) {
  const write = useWrite(onChanged);
  const [asking, setAsking] = useState<Confirm | null>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const others = c.submissions.filter((s) => s.author.id !== me);
  const pending = c.submissions.filter((s) => s.status === 'SUBMITTED').length;
  const judging = c.state === 'judging';
  const shown = c.submissions;
  if (c.state === 'upcoming' || (c.state === 'open' && !c.isPoster)) return null;

  const closeReason = pending > 0 ? `${pending} ${pending === 1 ? 'entry still needs' : 'entries still need'} a decision before judging can close.` : null;

  return (
    <Panel tone="white" radius={24}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PanelTitle className="text-[var(--ink)]">{c.state === 'closed' ? 'Accepted work' : `Entries (${shown.length})`}</PanelTitle>
        {c.isPoster && judging && (
          <button
            type="button"
            className={BTN_SOLID}
            disabled={write.busy || pending > 0}
            title={closeReason ?? undefined}
            onClick={() =>
              setAsking({
                title: 'Close judging?',
                body: 'This publishes the result: accepted entries become dated proof of work, and nothing can be changed afterwards.',
                label: 'Close judging',
                run: () => write.run('close judging', `/api/challenges/${encodeURIComponent(c.slug)}/close`, 'POST'),
              })
            }
          >
            Close judging
          </button>
        )}
      </div>
      {c.isPoster && judging && closeReason && <p className="mt-2 text-[12.5px] text-[var(--ink-2)]">{closeReason}</p>}
      <div ref={anchor}>
        <ErrorLine text={write.error} />
      </div>
      {shown.length === 0 ? (
        <p className="mt-3 text-[13px] text-[var(--ink-2)]">
          {c.state === 'closed'
            ? 'No entries were accepted.'
            : judging && !c.isPoster
              ? 'Entries are visible to verified members of the college until results are out.'
              : 'No entries yet.'}
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2.5">
          {shown.map((s) => (
            <EntryRow key={s.id} s={s} c={c} mine={s.author.id === me} busy={write.busy} run={write.run} />
          ))}
        </ul>
      )}
      {judging && !c.isPoster && others.length === 0 && shown.length > 0 && (
        <p className="mt-3 text-[12.5px] leading-[1.5] text-[var(--ink-3)]">
          You see your own entry here. Verified members of this challenge&apos;s audience see every entry during judging and can vote.
        </p>
      )}
      <ConfirmDialog confirm={asking} busy={write.busy} onClose={() => setAsking(null)} fallback={anchor} />
    </Panel>
  );
}
