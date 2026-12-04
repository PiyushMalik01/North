'use client';

import Link from 'next/link';
import { Layers, RefreshCw } from 'lucide-react';
import { ROUTES } from '@/constants';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { BUTTON } from '@/components/play/PromptBody';
import { describeError } from '@/components/play/api';
import { RankedDone } from '@/components/play/ranked/RankedDone';
import { RankedFriends } from '@/components/play/ranked/RankedFriends';
import { RankedOpen } from '@/components/play/ranked/RankedOpen';
import { RankedSet } from '@/components/play/ranked/RankedSet';
import { useRanked } from '@/components/play/ranked/useRanked';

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
          {retry && <button type="button" onClick={() => void r.read()} className={BUTTON}>Try again</button>}
        </div>
      </Page>
    );
  }

  const { ranked } = r.load;
  // Fewer than ten practice questions is a normal state for a new learner, in the server's words.
  if (ranked.state === 'open' && (!ranked.canStart || r.startError?.status === 409))
    return (
      <Page>
        {header}
        <EmptyState
          icon={Layers}
          hue="gold"
          title="Not enough practice questions yet"
          body={
            r.startError && r.startError.message !== 'http'
              ? r.startError.message
              : 'Ranked sets need ten practice questions. Start a few more skills first.'
          }
          action={{ label: 'Open the skill map', href: ROUTES.SKILL_MAP }}
        />
        <RankedFriends friends={ranked.friends} />
      </Page>
    );

  return (
    <Page>
      {header}
      {r.note && <p role="status" className="mb-3 text-[13px] font-semibold text-[var(--ink)]">{r.note}</p>}
      {r.refreshFailed && (
        <p role="alert" className="mb-3 text-[13px] font-semibold text-[var(--ink)]">
          Could not refresh.{' '}
          <button type="button" onClick={() => void r.read(true)} className="underline focus-visible:outline-2 focus-visible:outline-[var(--active)]">
            Try again.
          </button>
        </p>
      )}
      {ranked.state === 'open' && (
        <RankedOpen ranked={ranked} onStart={(n) => void r.start(n)} starting={r.starting} error={r.startError} />
      )}
      {ranked.state === 'in_progress' && (
        <RankedSet
          key={`${ranked.week}:${ranked.answered}`}
          ranked={ranked}
          onFinished={() => void r.read(true)}
          onStale={r.stale}
        />
      )}
      {ranked.state === 'done' && <RankedDone ranked={ranked} />}
      <RankedFriends friends={ranked.friends} />
    </Page>
  );
}
