'use client';

import Link from 'next/link';
import { Layers, RefreshCw } from 'lucide-react';
import { ROUTES } from '@/constants';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { BUTTON } from '../PromptBody';
import { describeError } from '../api';
import { RankedDone } from './RankedDone';
import { RankedFriends } from './RankedFriends';
import { RankedOpen } from './RankedOpen';
import { RankedSet } from './RankedSet';
import { useRanked } from './useRanked';

/** The Ranked Set page. The server decides every number; this shows it and sends the calls. */
export function RankedPlayer() {
  const r = useRanked();
  const header = (
    <PageHeader zone="spark" title="Ranked Set" lead="Ten questions a week. Call your score first, then see how close you got." />
  );

  if (r.load.status === 'loading')
    return (
      <Page>
        {header}
        <p role="status" className="py-16 text-center text-[13px] text-[var(--ink-2)]">Loading your set...</p>
      </Page>
    );

  if (r.load.status === 'failed') {
    const { text, retry } = describeError(r.load.error, 'ranked');
    return (
      <Page>
        {header}
        <div className="flex flex-col items-center">
          <EmptyState icon={RefreshCw} hue="salmon" title="Could not load your set" body={text} className="w-full" />
          {r.load.error.status === 401 && (
            <Link href={ROUTES.LOGIN} className={`${BUTTON} inline-flex items-center`}>Sign in</Link>
          )}
          {retry && <button type="button" onClick={() => r.read()} className={BUTTON}>Try again</button>}
        </div>
      </Page>
    );
  }

  const { ranked } = r.load;
  // Fewer than ten practice questions is a normal state for a new learner, in the server's words.
  if (r.startError?.status === 409 && ranked.state === 'open')
    return (
      <Page>
        {header}
        <EmptyState
          icon={Layers}
          hue="gold"
          title="Not enough practice questions yet"
          body={r.startError.message}
          action={{ label: 'Open the skill map', href: ROUTES.SKILL_MAP }}
        />
      </Page>
    );

  return (
    <Page>
      {header}
      {r.note && <p role="status" className="mb-3 text-[13px] font-semibold text-[var(--ink)]">{r.note}</p>}
      {ranked.state === 'open' && (
        <RankedOpen ranked={ranked} onStart={(n) => void r.start(n)} starting={r.starting} error={r.startError} />
      )}
      {ranked.state === 'in_progress' && (
        <RankedSet
          key={`${ranked.week}:${ranked.answered}`}
          ranked={ranked}
          onFinished={() => r.read(true)}
          onStale={r.stale}
        />
      )}
      {ranked.state === 'done' && <RankedDone ranked={ranked} />}
      <RankedFriends friends={ranked.friends} />
    </Page>
  );
}
