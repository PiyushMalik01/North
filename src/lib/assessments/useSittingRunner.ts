'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { readAttempt, saveAssessmentSection, type FailKind } from '@/lib/platform/sync';
import { clockOffsetMs } from '@/components/prove/deadline';
import { clearStoredAnswers } from '@/components/prove/useStoredState';
import { sittingPhase, sittingSecondsLeft } from '@/lib/assessments/sitting';
import { useProgressStore } from '@/store/progressStore';
import { useQuestStore } from '@/store/questStore';
import { useSkillStore } from '@/store/skillStore';
import type { AttemptDTO, SectionKind } from '@/lib/assessments/types';

export type SittingFailure = 'notfound' | 'unauthorized' | 'error';

type Phase =
  | { name: 'loading' }
  | { name: 'fail'; why: SittingFailure }
  | { name: 'run'; attempt: AttemptDTO; offsetMs: number }
  | { name: 'result'; attempt: AttemptDTO };

const LOADING: Phase = { name: 'loading' };
const CLOSE_POLL_MS = 3000;
const CLOSE_POLLS = 14;
const SAVE_DELAY_MS = 1200;

const failure = (kind: FailKind): SittingFailure =>
  kind === 'notfound' || kind === 'unauthorized' ? kind : 'error';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
  const pending = useRef<{ id: string; kind: SectionKind; answers: (number | null)[] } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const sending = useRef(false);
  const phase = view.id === id ? view.phase : LOADING;

  const show = useCallback((forId: string, next: Phase) => {
    if (forId === idRef.current) setView({ id: forId, phase: next });
  }, []);

  /** Move on with the attempt the server sent. */
  const settle = useCallback(
    (attempt: AttemptDTO, message?: string) => {
      if (attempt.id !== idRef.current) return;
      const where = sittingPhase(attempt);
      if (message) setAnnounce(message);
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
      pending.current = null;
      show(attempt.id, { name: 'result', attempt });
      if (attempt.status === 'GRADED') {
        // XP, rank and quests may all have moved.
        void useSkillStore.getState().refresh();
        void useQuestStore.getState().refresh();
        const { ownerId, hydrate } = useProgressStore.getState();
        if (ownerId) void hydrate(ownerId);
      }
    },
    [show]
  );

  /** The sitting moved on without this screen (closed by the server, a section already in): ask where it is now. */
  const recover = useCallback(
    async (attemptId: string, kind: FailKind) => {
      if (attemptId !== idRef.current) return;
      if (kind === 'unauthorized') return show(attemptId, { name: 'fail', why: 'unauthorized' });
      const out = await readAttempt(attemptId);
      if (out.ok) settle(out.value, 'This sitting had already moved on, so you are where it left off');
      else show(attemptId, { name: 'fail', why: failure(out.kind) });
    },
    [settle, show]
  );

  useEffect(() => {
    idRef.current = id;
    closingFor.current = null;
    pending.current = null;
    window.clearTimeout(timer.current);
    let live = true;
    void readAttempt(id).then((out) => {
      if (!live) return;
      if (out.ok) settle(out.value);
      else show(id, { name: 'fail', why: failure(out.kind) });
    });
    return () => {
      live = false;
    };
  }, [id, nonce, settle, show]);

  const reload = useCallback(() => {
    setView({ id, phase: LOADING });
    setNonce((n) => n + 1);
  }, [id]);

  const send = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    // A change that arrives while one save is out is sent right after it, latest only.
    for (let job = pending.current; job; job = pending.current) {
      pending.current = null;
      const out = await saveAssessmentSection(job.id, job.kind, job.answers);
      if (job.id !== idRef.current) break;
      // 409: the server closed it. A plain fault (network, 429) is retried by the next change.
      if (!out.ok && out.kind !== 'error') {
        void recover(job.id, out.kind);
        break;
      }
    }
    sending.current = false;
  }, [recover]);

  /** The learner changed a quiz answer: save it a moment later, latest only. */
  const onAnswers = useCallback(
    (kind: SectionKind, answers: (number | null)[]) => {
      pending.current = { id: idRef.current, kind, answers };
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void send(), SAVE_DELAY_MS);
    },
    [send]
  );

  /** The clock reached zero: save what is on screen, then wait for the server to close and grade it. Once per sitting. */
  const closeOut = useCallback(async () => {
    const forId = idRef.current;
    if (closingFor.current === forId) return;
    closingFor.current = forId;
    setClosing({ id: forId, stuck: false });
    window.clearTimeout(timer.current);
    await send();
    for (let i = 0; i < CLOSE_POLLS; i++) {
      await sleep(CLOSE_POLL_MS);
      if (idRef.current !== forId) return;
      const out = await readAttempt(forId);
      if (idRef.current !== forId) return;
      if (out.ok && sittingPhase(out.value) !== 'run') return settle(out.value, 'Time is up. Your sitting was handed in');
      if (!out.ok && out.kind !== 'error') return void recover(forId, out.kind);
    }
    setClosing({ id: forId, stuck: true });
  }, [send, settle, recover]);

  const checkAgain = useCallback(() => {
    closingFor.current = null;
    void closeOut();
  }, [closeOut]);

  return {
    phase,
    announce,
    closing: closing?.id === id ? closing : null,
    reload,
    settle,
    recover,
    onAnswers,
    closeOut,
    checkAgain,
  };
}
