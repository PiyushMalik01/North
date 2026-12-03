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
import { UnavailableCard } from './cards/UnavailableCard';
import { Recap } from './Recap';
import { BUTTON, PromptBody } from './PromptBody';
import { describeError } from './api';
import { isTyping } from './keys';
import { useStackPlayer } from './useStackPlayer';

/** Today's Stack: one card at a time, nothing moves on by itself. */
export function StackPlayer() {
  const p = useStackPlayer();
  const { load, canNext, next } = p;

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
        {p.playable ? (
          <PromptBody play={p.play} retry={p.retry} onNext={p.next} onSkip={p.canNext ? p.next : undefined} />
        ) : (
          <>
            <UnavailableCard />
            <button type="button" onClick={p.next} className={BUTTON}>Skip this card</button>
          </>
        )}
      </Panel>

    </Page>
  );
}
