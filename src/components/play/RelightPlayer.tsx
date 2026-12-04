'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Moon } from 'lucide-react';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { Meter } from '@/components/app/ui/Meter';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { RELIGHT_RUN } from '@/lib/play/rules';
import type { DimNode } from '@/lib/play/types';
import { useSkillStore } from '@/store/skillStore';
import { BUTTON } from '@/components/play/PromptBody';
import { RelightRound } from '@/components/play/RelightRound';
import { useToday } from '@/components/play/useToday';

/** The learner's dim nodes: read-only on most days, a relight round on Sunday (the server decides). */
export function RelightPlayer() {
  const userId = useSession().data?.user?.id;
  const { today, failed, retry } = useToday();
  const [playing, setPlaying] = useState<DimNode | null>(null);

  const changed = () => {
    retry(); // the list and the Today panel read the new run
    // `load` also works on a cold load, where `refresh` has no owner yet: the map stops drawing a relit node dim.
    if (userId) void useSkillStore.getState().load(userId);
  };

  return (
    <Page>
      <PageHeader
        zone="spark"
        title="Relight"
        lead={`A skill you proved dims when two recalls in a row are missed or late. It stays proven and keeps its XP, and counts half toward your Aura while it is dim. Recall it right ${RELIGHT_RUN} times in a row to light it again.`}
      />
      {playing ? (
        <RelightRound key={playing.skillId} node={playing} onBack={() => setPlaying(null)} onChanged={changed} />
      ) : failed ? (
        <div role="alert" className="text-[13.5px] font-semibold text-[var(--ink)]">
          <p>Could not load your dim skills.</p>
          <button type="button" onClick={retry} className={BUTTON}>Try again</button>
        </div>
      ) : !today ? (
        <p role="status" className="text-[13px] text-[var(--ink-2)]">Loading...</p>
      ) : today.dim.length === 0 ? (
        <EmptyState
          icon={Moon}
          hue="mint"
          title="Nothing is dim"
          body="A skill you have proved only dims when you miss its recalls twice in a row. None of yours is dim right now."
        />
      ) : (
        <Panel>
          <p className="text-[13.5px] text-[var(--ink-2)]">
            {today.relightOpen
              ? 'Relight rounds are open today. Pick a skill and answer its Echo cards.'
              : 'Relight rounds open on Sunday (India time). Until then, each skill\'s next Echo comes up in your Stack when it is due.'}
          </p>
          <ul className="mt-4 grid gap-3">
            {today.dim.map((d) => (
              <li key={d.skillId} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] bg-[var(--panel-2)] p-3">
                <div className="min-w-0 flex-1 basis-48">
                  <Link href={`/skills/${d.slug}`} className="block truncate text-[14px] font-bold text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]">
                    {d.name}
                  </Link>
                  <Meter
                    className="mt-2"
                    label="Right in a row"
                    caption={`${d.rightInARow} of ${RELIGHT_RUN}`}
                    value={(d.rightInARow / RELIGHT_RUN) * 100}
                  />
                </div>
                {today.relightOpen && (
                  <button type="button" aria-label={`Relight ${d.name}`} onClick={() => setPlaying(d)} className={`${BUTTON} mt-0`}>
                    Relight
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </Page>
  );
}
