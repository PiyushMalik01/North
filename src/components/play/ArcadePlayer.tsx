'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Page } from '@/components/app/ui/Page';
import { PageHeader } from '@/components/app/ui/PageHeader';
import { Panel } from '@/components/app/ui/Panel';
import { ROUTES } from '@/constants';
import type { IssuedPrompt, PlayKind } from '@/lib/play/types';
import { SECONDARY } from './cards/parts';
import { ArcadeList } from './ArcadeList';
import { BUTTON, PromptBody } from './PromptBody';
import { PlayError, describeError, playRequest } from './api';
import { usePromptSlot, useRetry } from './usePromptSlot';
import { useToday } from './useToday';

interface Current {
  kind: PlayKind;
  id: string;
}
type Issue = { status: 'idle' } | { status: 'busy'; kind: PlayKind } | { status: 'failed'; kind: PlayKind; error: PlayError };

const STORE = 'north:arcade';
const keep = (c: Current | null) =>
  c ? sessionStorage.setItem(STORE, JSON.stringify(c)) : sessionStorage.removeItem(STORE);

/** Any card kind on its own: pick one, play it, then another or back to the list. */
export function ArcadePlayer() {
  const [current, setCurrent] = useState<Current | null>(null);
  const [issue, setIssue] = useState<Issue>({ status: 'idle' });
  const asking = useRef(0);
  const pending = useRef(false);
  const { today } = useToday();

  const go = useCallback((c: Current | null) => {
    setCurrent(c);
    keep(c);
  }, []);
  // A reload in the middle of a card comes back to the same card; opening it again keeps its clock.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) ?? 'null') as Current | null;
      if (saved && typeof saved.id === 'string' && typeof saved.kind === 'string') setCurrent(saved);
    } catch {
      sessionStorage.removeItem(STORE);
    }
  }, []);

  const play = usePromptSlot(current?.id, true, () => sessionStorage.removeItem(STORE));
  const retry = useRetry(current?.id, (id) => go(current && { ...current, id }));

  /** Ask for a card. An answer that comes after the learner left, or asked again, is dropped. */
  async function start(kind: PlayKind) {
    if (pending.current) return;
    pending.current = true;
    const mine = ++asking.current;
    setIssue({ status: 'busy', kind });
    try {
      const { promptId } = await playRequest<IssuedPrompt>('/api/play/prompts', { kind });
      if (asking.current !== mine) return;
      go({ kind, id: promptId });
      setIssue({ status: 'idle' });
    } catch (error) {
      if (asking.current === mine) setIssue({ status: 'failed', kind, error: error as PlayError });
    } finally {
      if (asking.current === mine) pending.current = false;
    }
  }
  function back() {
    asking.current++;
    pending.current = false;
    setIssue({ status: 'idle' });
    go(null);
  }

  const failed = issue.status === 'failed' ? issue : null;
  const fault = failed && (failed.error.status === 409
    ? { text: failed.error.message, retry: false }
    : describeError(failed.error, 'issue'));
  const faultView = failed && fault && (
    <div role="alert" className="mt-4 text-[13.5px] font-semibold text-[var(--ink)]">
      <p>{fault.text}</p>
      {failed.error.status === 409 && (
        <Link href={ROUTES.SKILL_MAP} className={`${BUTTON} inline-flex items-center`}>Open the skill map</Link>
      )}
      {failed.error.status === 401 && (
        <Link href={ROUTES.LOGIN} className={`${BUTTON} inline-flex items-center`}>Sign in</Link>
      )}
      {fault.retry && <button type="button" onClick={() => void start(failed.kind)} className={BUTTON}>Try again</button>}
    </div>
  );

  return (
    <Page>
      <PageHeader zone="spark" title="Arcade" lead="Pick any kind of card and play it on its own. Nothing here is a test." />
      {current ? (
        <Panel>
          <PromptBody play={play} retry={retry} onNext={() => void start(current.kind)}>
            {play.slot?.result && (
              <button
                type="button"
                aria-disabled={issue.status === 'busy'}
                onClick={() => void start(current.kind)}
                className={BUTTON}
              >
                {issue.status === 'busy' ? 'Getting the next one...' : 'Another one'}
              </button>
            )}
            {faultView}
            <button type="button" onClick={back} className={`${SECONDARY} mt-3`}>
              Back to the list
            </button>
          </PromptBody>
        </Panel>
      ) : (
        <>
          <ArcadeList
            echoes={(today?.echoesDue ?? 0) > 0}
            busy={issue.status === 'busy' ? issue.kind : null}
            onPick={(kind) => void start(kind)}
          />
          {faultView}
        </>
      )}
    </Page>
  );
}
