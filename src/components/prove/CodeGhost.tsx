'use client';

import { useEffect, useState } from 'react';
import { Ghost as GhostIcon } from 'lucide-react';

import { Panel } from '@/components/app/ui/Panel';
import { Chip } from '@/components/app/ui/Chip';
import { ghostOf, type Ghost } from '@/lib/grader/ghost';
import { clock, sittingStart } from '@/lib/grader/sitting';
import { fetchCodeHistory } from '@/lib/platform/sync';

/**
 * A private replay of the learner's best earlier sitting on this challenge, shown on the practice
 * screen only. Nothing renders until a ghost exists, so a first attempt sees no empty box.
 * `refreshKey` reloads it after each submission.
 */
export function CodeGhost({ challengeId, refreshKey }: { challengeId: string; refreshKey: number }) {
  const [ghost, setGhost] = useState<Ghost | null>(null);
  // Null until mounted: the clock needs the browser.
  const [start, setStart] = useState<number | null>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage exists only in the browser, so this can not be the initial state
    setStart(sittingStart(challengeId));
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [challengeId]);

  useEffect(() => {
    if (start === null) return;
    let live = true;
    void fetchCodeHistory(challengeId).then((out) => {
      // A failed refresh keeps the ghost already on screen.
      if (live && out.ok) setGhost(ghostOf(out.value, start));
    });
    return () => {
      live = false;
    };
  }, [challengeId, refreshKey, start]);

  if (!ghost || start === null) return null;
  const elapsed = Math.max(0, now - start);
  const had = ghost.marks.filter((m) => m.atMs <= elapsed).at(-1)?.passed ?? 0;
  const of = ghost.total === null ? 'tests' : `of ${ghost.total} tests`;

  return (
    <Panel tone="cream" radius={18} className="mt-3" as="section">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[var(--ink)]">
          <GhostIcon size={14} aria-hidden /> Ghost
        </span>
        <span className="font-mono text-[12px] text-[var(--ink-2)]" aria-live="off">
          You {clock(elapsed)} - ghost had {had} {of}
        </span>
      </div>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {ghost.marks.map((m) => (
          <li key={m.passed}>
            <Chip variant={m.atMs <= elapsed ? 'ink' : 'quiet'}>
              Passed {m.passed} {of} at {clock(m.atMs)}
            </Chip>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
