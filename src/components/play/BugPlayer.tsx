'use client';

import Link from 'next/link';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import { BugResult } from './BugResult';
import { CARDS } from './cards';
import { PRIMARY } from './cards/parts';
import { Clock } from './Clock';
import { describeError, readFault } from './api';
import { useDailyBug } from './useDailyBug';

/** One bug hunt a day, the same for everyone, one try: tap the buggy line. */
export function BugPlayer() {
  const { dto, loadError, note, reload, play } = useDailyBug();
  const { slot } = play;
  const opened = slot?.opened;
  const Card = opened ? CARDS[opened.kind] : undefined;
  // After a 409 the card is out of date: retrying means reading the bug again, never sending the answer again.
  const stale = slot?.error?.cause.status === 409;
  const fault = slot?.error && dto?.state === 'open' && !(stale && loadError) ? describeError(slot.error.cause, slot.error.at, false) : null;
  const waiting = !!slot?.result && dto?.state === 'open';

  return (
    <Page>
      <PageHeader zone="spark" title="Daily Bug" lead="One bug a day, the same for everyone. Pick the line with the bug. You get one try." />
      {note && <p role="status" className="mb-3 text-[13.5px] font-semibold text-[var(--ink)]">{note}</p>}
      {!dto && !loadError && <p role="status" className="text-[13px] text-[var(--ink-2)]">Loading today&apos;s bug...</p>}
      {loadError && (
        <Panel>
          <p role="alert" className="text-[13.5px] font-semibold text-[var(--ink)]">
            {waiting ? 'Your pick was sent, but the result could not be loaded.' : readFault(loadError, "today's bug")}
          </p>
          {loadError.status === 401 ? (
            <Link href={ROUTES.LOGIN} className={`${PRIMARY} mt-3 inline-flex items-center`}>Sign in</Link>
          ) : (
            <button type="button" onClick={reload} className={`${PRIMARY} mt-3`}>Try again</button>
          )}
        </Panel>
      )}
      {dto && (
        <Panel>
          <h2 className="text-[17px] font-extrabold text-[var(--ink)]">Daily bug #{dto.number}</h2>
          <p className="mt-1 text-[13px] font-semibold text-[var(--ink-2)]">
            {dto.state === 'open' ? 'One try: your first pick is your answer.' : 'Finished for today.'}
          </p>
          {dto.state === 'open' && !opened && !fault && <p role="status" className="mt-3 text-[13px] text-[var(--ink-2)]">Opening the bug...</p>}
          {opened && !slot.result && <div className="mt-3"><Clock opened={opened} offset={slot.offset ?? 0} /></div>}
          {Card && opened && (dto.state === 'open' || !!slot.result) && (
            <div role="group" aria-label="Today's bug" className="mt-3">
              <Card
                key={slot.id}
                payload={opened.payload}
                calm={opened.calm}
                locked={!!slot.sending || !!slot.result}
                reveal={slot.result?.reveal ?? null}
                onRespond={(r) => void play.respond(r)}
              />
            </div>
          )}
          {fault && (
            <div role="alert" className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">
              <p>{fault.text}</p>
              {slot?.error?.cause.status === 401 && <Link href={ROUTES.LOGIN} className={`${PRIMARY} mt-2 inline-flex items-center`}>Sign in</Link>}
              {fault.retry && (
                <button type="button" onClick={stale ? reload : slot?.error?.at === 'open' ? play.retryOpen : play.retryAnswer} className={`${PRIMARY} mt-2`}>
                  Try again
                </button>
              )}
            </div>
          )}
          {dto.state === 'done' && <BugResult dto={dto} />}
        </Panel>
      )}
    </Page>
  );
}
