'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readAttempt, type FailKind, type Outcome } from '@/lib/platform/sync';
import { clockOffsetMs } from '@/components/prove/deadline';
import { clearStoredAnswers } from '@/components/prove/useStoredState';
import { sittingPhase, sittingSecondsLeft } from '@/lib/assessments/sitting';
import { useAutosave, useLife } from '@/lib/assessments/useAutosave';
import { useProgressStore } from '@/store/progressStore';
import { useQuestStore } from '@/store/questStore';
import { useSkillStore } from '@/store/skillStore';
import type { AttemptDTO } from '@/lib/assessments/types';

export type SittingFailure = 'notfound' | 'unauthorized' | 'busy' | 'error';

type Phase =
  | { name: 'loading' }
  | { name: 'fail'; why: SittingFailure }
  | { name: 'run'; attempt: AttemptDTO; offsetMs: number }
  | { name: 'result'; attempt: AttemptDTO };

const LOADING: Phase = { name: 'loading' };
const CLOSE_POLL_MS = 3000;
const CLOSE_POLLS = 14;
const FLUSH_BEFORE_POLL_MS = 10_000;

const failure = (out: Extract<Outcome<unknown>, { ok: false }>): SittingFailure =>
  out.kind === 'notfound' || out.kind === 'unauthorized' ? out.kind : out.status === 429 ? 'busy' : 'error';

/** Whole seconds left to the server's deadline, recomputed from timestamps each second and when the tab wakes. Null when there is none. */
export function useSittingLeft(deadlineAt: string | null, offsetMs: number): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadlineAt) return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [deadlineAt]);
  return deadlineAt ? sittingSecondsLeft(deadlineAt, offsetMs, now) : null;
}

/**
 * Where a learner is in one timed sitting (mock, sprint or boss), rebuilt from the
 * server by attempt id. State belongs to the id: moving to another id shows
 * loading, and any answer that was meant for the old id is dropped.
 */
export function useSittingRunner(id: string) {
  const [view, setView] = useState<{ id: string; phase: Phase }>({ id, phase: LOADING });
  const [closing, setClosing] = useState<{ id: string; stuck: boolean } | null>(null);
  const [announce, setAnnounce] = useState('');
  const [nonce, setNonce] = useState(0);
  const idRef = useRef(id);
  const closingFor = useRef<string | null>(null);
  const refused = useRef<{ onRefused: (attemptId: string, kind: FailKind) => void }>({ onRefused: () => {} });
  const life = useLife(id);
  const save = useAutosave(id, life, refused);
  const phase = view.id === id ? view.phase : LOADING;

  const show = useCallback((forId: string, next: Phase) => {
    if (forId === idRef.current) setView({ id: forId, phase: next });
  }, []);

  const { drop } = save;
  /** Move on with the attempt the server sent. */
  const settle = useCallback(
    (attempt: AttemptDTO, message?: string) => {
      if (attempt.id !== idRef.current) return;
      const where = sittingPhase(attempt);
      if (message) setAnnounce(message);
      // A section that is in needs no save: a queued one would only meet a 409.
      drop(attempt.sections.filter((s) => s.submitted).map((s) => s.kind));
      if (where === 'run') {
        const offsetMs = attempt.now ? clockOffsetMs(attempt.now, Date.now()) : 0;
        show(attempt.id, { name: 'run', attempt, offsetMs });
        return;
      }
      if (where === null) {
        show(attempt.id, { name: 'fail', why: 'notfound' });
        return;
      }
      clearStoredAnswers(attempt.id);
      show(attempt.id, { name: 'result', attempt });
      if (attempt.status === 'GRADED') {
        // XP, rank and quests may all have moved.
        void useSkillStore.getState().refresh();
        void useQuestStore.getState().refresh();
        const { ownerId, hydrate } = useProgressStore.getState();
        if (ownerId) void hydrate(ownerId);
      }
    },
    [show, drop]
  );

  /** The sitting moved on without this screen: ask the server where it is now. `quiet` for a refused save, which is not news. */
  const recover = useCallback(
    async (attemptId: string, kind: FailKind, quiet = false) => {
      if (attemptId !== idRef.current) return;
      if (kind === 'unauthorized') return show(attemptId, { name: 'fail', why: 'unauthorized' });
      const out = await readAttempt(attemptId);
      if (out.ok) settle(out.value, quiet ? undefined : 'This sitting had already moved on, so you are where it left off');
      else show(attemptId, { name: 'fail', why: failure(out) });
    },
    [settle, show]
  );

  useEffect(() => {
    refused.current = { onRefused: (attemptId, kind) => void recover(attemptId, kind, true) };
  }, [recover]);

  useEffect(() => {
    idRef.current = id;
    closingFor.current = null;
    let live = true;
    void readAttempt(id).then((out) => {
      if (!live) return;
      if (out.ok) settle(out.value);
      else show(id, { name: 'fail', why: failure(out) });
    });
    return () => {
      live = false;
    };
  }, [id, nonce, settle, show]);

  const reload = useCallback(() => {
    setView({ id, phase: LOADING });
    setNonce((n) => n + 1);
  }, [id]);

  const { flush } = save;
  const { gen, pause } = life;
  /** The clock reached zero: finish saving, then wait for the server to close and grade it. Once per sitting. */
  const closeOut = useCallback(async () => {
    const forId = idRef.current;
    const mine = gen.current;
    const live = () => idRef.current === forId && gen.current === mine;
    if (closingFor.current === forId) return;
    closingFor.current = forId;
    setClosing({ id: forId, stuck: false });
    // The in-flight save and the queued one go first, but a dead network must not hold the polling back.
    await Promise.race([flush(), pause(FLUSH_BEFORE_POLL_MS)]);
    for (let i = 0; i < CLOSE_POLLS && live(); i++) {
      await pause(CLOSE_POLL_MS);
      if (!live()) return;
      const out = await readAttempt(forId);
      if (!live()) return;
      if (out.ok && sittingPhase(out.value) !== 'run') return settle(out.value, 'Time is up. Your sitting was handed in');
      if (!out.ok && out.kind !== 'error') return void recover(forId, out.kind);
    }
    if (live()) setClosing({ id: forId, stuck: true });
  }, [flush, gen, pause, settle, recover]);

  const checkAgain = useCallback(() => {
    closingFor.current = null;
    void closeOut();
  }, [closeOut]);

  return {
    phase,
    announce,
    closing: closing?.id === id ? closing : null,
    saveState: save.state,
    reload,
    settle,
    recover,
    onAnswers: save.queueAnswers,
    closeOut,
    checkAgain,
  };
}
