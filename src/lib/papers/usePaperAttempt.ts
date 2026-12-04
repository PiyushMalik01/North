'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getAttempt,
  errorOf,
  retryable,
  saveAnswers,
  saveOnExit,
  statusOf,
  submitAttempt,
  type Attempt,
} from '@/lib/papers/client';
import { answersPayload, type AnswerValue, type Answers, type Clock } from '@/lib/papers/logic';

export type SaveState = 'saved' | 'dirty' | 'saving' | 'retrying' | 'failed';

const DEBOUNCE_MS = 800;
const RETRY_MS = 4000;

/**
 * One attempt, from first read to hand-in. Mount it keyed by the attempt id so a new id starts clean.
 *
 * Saves are one at a time and always send the newest text. A reply only moves the "saved up to" mark and
 * the clock: it never writes answers back into the boxes, so a late reply cannot undo typing.
 */
export function usePaperAttempt(id: string) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [clock, setClock] = useState<Clock | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [notice, setNotice] = useState<{ text: string; status: number } | null>(null);
  const [closedNote, setClosedNote] = useState(false);
  const [loadError, setLoadError] = useState<{ text: string; status: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const alive = useRef(true);
  const attemptRef = useRef<Attempt | null>(null);
  const answersRef = useRef<Answers>({});
  const editSeq = useRef(0);
  const savedSeq = useRef(0);
  const inflight = useRef(false);
  const submitLock = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const retryTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** The server's `now` applies at the middle of the request, so the clock is stamped there. */
  const adopt = useCallback((a: Attempt, t0 = performance.now()) => {
    attemptRef.current = a;
    setAttempt(a);
    setClock({ deadlineAt: a.deadlineAt, serverNow: a.now, receivedAt: (t0 + performance.now()) / 2 });
    answersRef.current = a.answers ?? {};
    setAnswers(answersRef.current);
    savedSeq.current = editSeq.current;
    setSaveState('saved');
  }, []);

  const load = useCallback(async () => {
    setLoadError(null);
    const t0 = performance.now();
    try {
      const a = await getAttempt(id);
      if (alive.current) adopt(a, t0);
    } catch (e) {
      if (alive.current) setLoadError(errorOf(e, 'open this attempt'));
    }
  }, [id, adopt]);

  /** The server closed the attempt: say so if typing is about to be replaced by its copy, then re-read. */
  const closedOnServer = useCallback(async () => {
    if (savedSeq.current !== editSeq.current) setClosedNote(true);
    await load();
  }, [load]);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    if (submitLock.current || inflight.current || savedSeq.current === editSeq.current) return;
    const seq = editSeq.current;
    inflight.current = true;
    setSaveState('saving');
    const t0 = performance.now();
    try {
      const s = await saveAnswers(id, answersRef.current);
      if (!alive.current) return;
      savedSeq.current = Math.max(savedSeq.current, seq);
      setClock({ deadlineAt: s.deadlineAt, serverNow: s.now, receivedAt: (t0 + performance.now()) / 2 });
      setNotice(null);
    } catch (e) {
      if (!alive.current) return;
      if (statusOf(e) === 409) {
        // The server closed the attempt: show what it graded.
        if (!submitLock.current) void closedOnServer();
      } else if (retryable(e)) {
        setSaveState('retrying');
        timer.current = setTimeout(() => void flush(), RETRY_MS);
      } else {
        setSaveState('failed');
        setNotice(errorOf(e, 'save your answers'));
      }
      return;
    } finally {
      inflight.current = false;
    }
    if (savedSeq.current !== editSeq.current) void flush();
    else setSaveState('saved');
  }, [id, closedOnServer]);

  const edit = useCallback(
    (qid: string, value: AnswerValue, immediate = false) => {
      if (submitLock.current) return;
      answersRef.current = { ...answersRef.current, [qid]: value };
      setAnswers(answersRef.current);
      editSeq.current += 1;
      setSaveState('dirty');
      clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), immediate ? 0 : DEBOUNCE_MS);
    },
    [flush]
  );

  const submit = useCallback(
    async (auto = false) => {
      const current = attemptRef.current;
      if (submitLock.current || !current || current.status !== 'IN_PROGRESS') return;
      submitLock.current = true;
      clearTimeout(timer.current);
      clearTimeout(retryTimer.current);
      setSubmitting(true);
      setNotice(null);
      const t0 = performance.now();
      try {
        const body = answersPayload(current.paper.questions, answersRef.current);
        const a = await submitAttempt(id, body);
        if (alive.current) adopt(a, t0);
      } catch (e) {
        if (!alive.current) return;
        if (statusOf(e) === 409) {
          await closedOnServer();
          return;
        }
        submitLock.current = false;
        setNotice(errorOf(e, 'hand in'));
        if (auto && retryable(e)) retryTimer.current = setTimeout(() => void submit(true), RETRY_MS);
      } finally {
        if (alive.current) setSubmitting(false);
      }
    },
    [id, adopt, closedOnServer]
  );

  useEffect(() => {
    alive.current = true;
    void load();
    const leave = () => {
      if (submitLock.current || savedSeq.current === editSeq.current) return;
      saveOnExit(id, answersRef.current);
    };
    const onHide = () => document.visibilityState === 'hidden' && leave();
    const onOnline = () => void flush();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', leave);
    window.addEventListener('online', onOnline);
    return () => {
      // Leaving inside the app: send what was typed since the last save.
      leave();
      alive.current = false;
      clearTimeout(timer.current);
      clearTimeout(retryTimer.current);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('online', onOnline);
    };
  }, [id, load, flush]);

  return { attempt, answers, clock, saveState, notice, loadError, submitting, closedNote, dismissClosedNote: () => setClosedNote(false), edit, flush, submit, reload: load, adopt };
}
