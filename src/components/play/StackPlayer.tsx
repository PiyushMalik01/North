'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Layers, RefreshCw } from 'lucide-react';
import { ROUTES } from '@/constants';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { Meter } from '@/components/app/ui/Meter';
import { EmptyState } from '@/components/app/ui/EmptyState';
import { CARDS } from './cards';
import { UnavailableCard } from './cards/UnavailableCard';
import { Clock } from './Clock';
import { Recap } from './Recap';
import { Verdict } from './Verdict';
import { describeError } from './api';
import { isTyping } from './keys';
import { useStackPlayer } from './useStackPlayer';

const BUTTON =
  'mt-3 min-h-11 rounded-full bg-[var(--active)] px-5 text-[13px] font-bold text-[var(--active-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--active)]';

/** Today's Stack: one card at a time, nothing moves on by itself. */
export function StackPlayer() {
  const p = useStackPlayer();
  const { load, card, slot, canNext, next } = p;

  const go = useRef(next);
  useEffect(() => {
    go.current = canNext ? next : () => {};
  });
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTyping(e)) return;
      const onControl = (e.target as HTMLElement).closest('button:not([aria-disabled=true]),a');
      if ((e.key === 'Enter' || e.key === ' ') && onControl) return; // the control's own click does it
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        go.current();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const header = (
    <PageHeader zone="spark" title="Stack" lead="Today's practice, a few cards at a time. Nothing here is a test." />
  );

  if (load.status === 'loading')
    return (
      <Page>
        {header}
        <p role="status" className="py-16 text-center text-[13px] text-[var(--ink-2)]">Dealing your Stack...</p>
      </Page>
    );

  if (load.status === 'failed') {
    const { text, retry } = describeError(load.error, 'load');
    return (
      <Page>
        {header}
        <div className="flex flex-col items-center">
          <EmptyState icon={RefreshCw} hue="salmon" title="Could not load your Stack" body={text} className="w-full" />
          {load.error.status === 401 && (
            <Link href={ROUTES.LOGIN} className={`${BUTTON} inline-flex items-center`}>Sign in</Link>
          )}
          {retry && <button type="button" onClick={p.reload} className={BUTTON}>Try again</button>}
        </div>
      </Page>
    );
  }

  const total = load.stack.cards.length;
  if (total === 0)
    return (
      <Page>
        {header}
        <EmptyState
          icon={Layers}
          hue="gold"
          title="Nothing to practise yet"
          body="Open the skill map to pick a skill to work on."
          action={{ label: 'Open the skill map', href: ROUTES.SKILL_MAP }}
        />
      </Page>
    );

  if (p.done)
    return (
      <Page>
        {header}
        {p.recap ? (
          <Recap recap={p.recap} />
        ) : (
          <EmptyState
            icon={Layers}
            hue="gold"
            title="That is all you can play today"
            body="The rest of today's Stack needs card types that are not ready yet. They will be here later."
            action={{ label: 'Back to your nest', href: ROUTES.DASHBOARD }}
          />
        )}
      </Page>
    );

  const Card = card ? CARDS[card.kind] : undefined;
  const error = slot?.error;
  const fault = error ? describeError(error.cause, error.at) : null;
  const inFlight = !slot?.opened && !error && Card;

  return (
    <Page>
      {header}
      <Meter
        value={((p.position - 1) / total) * 100}
        label={`Card ${p.position} of ${total}`}
        caption="Stack progress"
        hue="mint"
        className="mb-3"
      />
      <Panel>
        {slot?.opened && !slot.result && <div className="mb-3"><Clock opened={slot.opened} offset={slot.offset ?? 0} /></div>}
        {!Card && <UnavailableCard />}
        {inFlight && <p role="status" className="text-[13px] text-[var(--ink-2)]">Opening the card...</p>}
        {Card && slot?.opened && card && (
          <div role="group" aria-label="Current card">
          <Card
            key={card.promptId}
            payload={slot.opened.payload}
            calm={slot.opened.calm}
            locked={!!slot.sending || !!slot.result}
            reveal={slot.result?.reveal ?? null}
            onRespond={(r) => void p.respond(r)}
          />
          </div>
        )}
        {slot?.result && <Verdict result={slot.result} onNext={next} />}
        {fault && (
          <div role="alert" className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">
            <p>{fault.text}</p>
            {error?.cause.status === 401 && (
              <Link href={ROUTES.LOGIN} className={`${BUTTON} inline-flex items-center`}>Sign in</Link>
            )}
            {fault.retry && (
              <button type="button" onClick={error?.at === 'open' ? p.retryOpen : p.retryAnswer} className={BUTTON}>
                Try again
              </button>
            )}
          </div>
        )}
        {canNext && !slot?.result && (
          <button type="button" onClick={next} className={BUTTON}>Skip this card</button>
        )}
      </Panel>
    </Page>
  );
}
