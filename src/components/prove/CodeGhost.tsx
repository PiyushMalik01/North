'use client';

import { useEffect, useState } from 'react';
import { Check, Ghost as GhostIcon } from 'lucide-react';

import { Panel } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import { ghostOf, type Ghost } from '@/lib/grader/ghost';
import { clock, sittingStart } from '@/lib/grader/sitting';
import { fetchCodeHistory } from '@/lib/platform/sync';

const tests = (passed: number, total: number | null) =>
  total === null ? `${passed} ${passed === 1 ? 'test' : 'tests'}` : `${passed} of ${total} ${total === 1 ? 'test' : 'tests'}`;

/**
 * A private replay of the learner's best earlier sitting on this challenge, shown on the practice
 * screen only. Nothing renders until a ghost exists, so a first attempt sees no empty box.
 * `refreshKey` reloads it after each submission.
 */
export function CodeGhost({ challengeId, refreshKey }: { challengeId: string; refreshKey: number }) {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  // This sitting's start, as the one clock the submit button also reads. Null until mounted.
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    let live = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage exists only in the browser, so this can not be the initial state
    setStart(sittingStart(challengeId));
    void fetchCodeHistory(challengeId).then((out) => {
      // A failed refresh keeps the ghost already on screen.
      if (!live || !out.ok) return;
      // Only durations come from the client: place this sitting on the server's clock.
      const current = sittingStart(challengeId);
      const serverStart = out.value.now - (Date.now() - current);
      // shortcut: the ghost comes from the newest 30 rows the endpoint returns, so a long practice history can lose an old best sitting; fine for a private replay.
      setGhost(ghostOf(out.value.submissions, serverStart));
      setStart(current);
    });
    return () => {
      live = false;
    };
  }, [challengeId, refreshKey]);

  const showing = ghost !== null;
  useEffect(() => {
    if (!showing) return;
    const tick = () => {
      setNow(Date.now());
      setStart(sittingStart(challengeId));
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [showing, challengeId]);

  if (!ghost || start === null) return null;
  const elapsed = Math.max(0, now - start);
  const reached = ghost.marks.filter((m) => m.atMs <= elapsed).at(-1);
  const had = reached ?? { passed: 0, total: ghost.marks[0].total };

  return (
    <Panel tone="cream" radius={18} className="mt-3" as="section">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[var(--ink)]">
          <GhostIcon size={14} aria-hidden /> Ghost
        </span>
        <span className="font-mono text-[12px] text-[var(--ink-2)]">
          You {clock(elapsed)} - ghost had {tests(had.passed, had.total)}
        </span>
      </div>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {ghost.marks.map((m) => {
          const done = m.atMs <= elapsed;
          return (
            <li key={m.passed}>
              <Chip variant={done ? 'ink' : 'quiet'}>
                {done && <Check size={11} strokeWidth={2.4} aria-hidden />}
                Passed {tests(m.passed, m.total)} at {clock(m.atMs)}
                <span className="sr-only">{done ? ', reached' : ', not reached yet'}</span>
              </Chip>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
