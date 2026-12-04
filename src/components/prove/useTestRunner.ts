'use client';

import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  readAssessmentSummary,
  readAttempt,
  startAssessment,
  type FailKind,
} from '@/lib/platform/sync';
import { useProgressStore } from '@/store/progressStore';
import { useQuestStore } from '@/store/questStore';
import { useSkillStore } from '@/store/skillStore';
import type { AssessmentSummary, AttemptDTO } from '@/lib/assessments/types';
import { clearStoredAnswers } from './useStoredState';

/** What a failed load means for the screen: a missing skill, a lost session, or a fault worth retrying. */
export type LoadFailure = 'notfound' | 'unauthorized' | 'error';

type Phase =
  | { name: 'loading' }
  | { name: 'fail'; why: LoadFailure }
  | { name: 'intro'; summary: AssessmentSummary }
  | { name: 'run'; attempt: AttemptDTO }
  | { name: 'result'; attempt: AttemptDTO };

const failure = (kind: FailKind): LoadFailure =>
  kind === 'notfound' || kind === 'unauthorized' ? kind : 'error';

/** The attempt has been touched, so a refresh should drop the learner back into it. */
const started = (a: AttemptDTO) => a.sections.some((s) => s.opened || s.submitted);

/**
 * Where a learner is in one skill's test, rebuilt from the server so a refresh lands in the right place.
 * `last` opens the learner's most recent attempt, so a graded result can be read again.
 */
export function useTestRunner(skill: string, last = false) {
  const [phase, setPhase] = useState<Phase>({ name: 'loading' });
  const [announce, setAnnounce] = useState('');
  const [nonce, setNonce] = useState(0);
  const [passPercent, setPassPercent] = useState<number | null>(null);
  const [name, setName] = useState<string | null>(null);
  /** The server refused a start because the skill is still locked. */
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    let live = true;
    void (async () => {
      const found = await readAssessmentSummary(skill);
      if (!found.ok) {
        if (live) setPhase({ name: 'fail', why: failure(found.kind) });
        return;
      }
      const summary = found.value;
      const wanted = last ? summary.latest : summary.attempt;
      const open = wanted ? await readAttempt(wanted.id) : null;
      if (!live) return;
      setPassPercent(summary.passPercent);
      setName(summary.name);
      if (open && !open.ok) setPhase({ name: 'fail', why: failure(open.kind) });
      else if (open?.value.status === 'IN_PROGRESS' && started(open.value)) {
        setPhase({ name: 'run', attempt: open.value });
      } else if (open && open.value.status !== 'IN_PROGRESS') {
        setPhase({ name: 'result', attempt: open.value });
      } else setPhase({ name: 'intro', summary });
    })();
    return () => {
      live = false;
    };
  }, [skill, last, nonce]);

  const reload = useCallback(() => {
    setPhase({ name: 'loading' });
    setNonce((n) => n + 1);
  }, []);

  /** Move on with the attempt the server sent back. */
  const settle = useCallback((attempt: AttemptDTO, message: string) => {
    setAnnounce(message);
    if (attempt.status === 'IN_PROGRESS') {
      setPhase({ name: 'run', attempt });
      return;
    }
    clearStoredAnswers(attempt.id);
    setPhase({ name: 'result', attempt });
    if (attempt.status === 'GRADED') {
      // The node, the map, the XP total and any skill-test quest may all have moved.
      void useSkillStore.getState().refresh();
      void useQuestStore.getState().refresh();
      const { ownerId, hydrate } = useProgressStore.getState();
      if (ownerId) void hydrate(ownerId);
    }
  }, []);

  /** The attempt moved on without this screen (a section already in, a finished attempt): ask the server where it is. */
  const recover = useCallback(
    async (attemptId: string, kind: FailKind) => {
      if (kind === 'unauthorized') {
        setPhase({ name: 'fail', why: 'unauthorized' });
        return;
      }
      const out = await readAttempt(attemptId);
      if (out.ok) settle(out.value, 'This test had already moved on, so you are where it left off');
      else setPhase({ name: 'fail', why: failure(out.kind) });
    },
    [settle]
  );

  const start = useCallback(async () => {
    const out = await startAssessment(skill);
    if (out.ok) settle(out.value, 'Test started');
    else if (out.kind === 'locked') setLocked(true);
    else if (out.kind === 'unauthorized') setPhase({ name: 'fail', why: 'unauthorized' });
    else if (out.kind !== 'error') toast.error(out.message);
    return out.ok;
  }, [skill, settle]);

  return { phase, announce, passPercent, name, locked, reload, settle, recover, start };
}
