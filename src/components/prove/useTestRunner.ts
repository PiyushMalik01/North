'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  fetchAssessmentSummary,
  fetchAttempt,
  startAssessment,
} from '@/lib/platform/sync';
import { useProgressStore } from '@/store/progressStore';
import { useSkillStore } from '@/store/skillStore';
import type { AssessmentSummary, AttemptDTO } from '@/lib/assessments/types';

export type Phase =
  | { name: 'loading' }
  | { name: 'error' }
  | { name: 'intro'; summary: AssessmentSummary }
  | { name: 'run'; attempt: AttemptDTO }
  | { name: 'result'; attempt: AttemptDTO };

/** The attempt has been touched, so a refresh should drop the learner back into it. */
const started = (a: AttemptDTO) => a.sections.some((s) => s.opened || s.submitted);

/** Where a learner is in one skill's test, rebuilt from the server so a refresh lands in the right place. */
/** `last` opens the learner's most recent attempt, so a graded result can be read again. */
export function useTestRunner(skill: string, last = false) {
  const [phase, setPhase] = useState<Phase>({ name: 'loading' });
  const [announce, setAnnounce] = useState('');
  const [nonce, setNonce] = useState(0);
  const [passPercent, setPassPercent] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const summary = await fetchAssessmentSummary(skill);
      const wanted = last ? summary?.latest : summary?.attempt;
      const open = wanted ? await fetchAttempt(wanted.id) : null;
      if (!live) return;
      setPassPercent(summary?.passPercent ?? null);
      if (!summary || (wanted && !open)) setPhase({ name: 'error' });
      else if (open?.status === 'IN_PROGRESS' && started(open)) setPhase({ name: 'run', attempt: open });
      else if (open && open.status !== 'IN_PROGRESS') setPhase({ name: 'result', attempt: open });
      else setPhase({ name: 'intro', summary });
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
    setPhase({ name: 'result', attempt });
    if (attempt.status === 'GRADED') {
      // The node, the map and the XP total may all have moved.
      void useSkillStore.getState().refresh();
      const { ownerId, hydrate } = useProgressStore.getState();
      if (ownerId) void hydrate(ownerId);
    }
  }, []);

  const start = useCallback(async () => {
    const attempt = await startAssessment(skill);
    if (attempt) settle(attempt, 'Test started');
    return attempt !== null;
  }, [skill, settle]);

  return { phase, announce, passPercent, reload, settle, start };
}
