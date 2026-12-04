'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { saveAssessmentSection, type FailKind } from '@/lib/platform/sync';
import { backoffMs, dropKinds, queueSave, requeue, takeNext, type Choices, type SaveQueue } from '@/lib/assessments/saveQueue';
import type { SectionKind } from '@/lib/assessments/types';

const SAVE_DELAY_MS = 1200;

export type SaveState = 'idle' | 'saving' | 'saved' | 'retrying';

/**
 * What belongs to one attempt id: a generation number that changes (so old async work can tell it is stale)
 * when the id changes or the screen goes, and a `pause` that every such change cuts short.
 */
export function useLife(id: string) {
  const gen = useRef(0);
  const waits = useRef(new Set<() => void>());
  const wake = useCallback(() => [...waits.current].forEach((w) => w()), []);
  const bump = useCallback(() => {
    gen.current += 1;
  }, []);
  useEffect(() => {
    bump();
    const online = () => wake();
    window.addEventListener('online', online);
    return () => {
      window.removeEventListener('online', online);
      bump();
      wake();
    };
  }, [id, wake, bump]);
  const pause = useCallback(
    (ms: number) =>
      new Promise<void>((resolve) => {
        const done = () => {
          clearTimeout(t);
          waits.current.delete(done);
          resolve();
        };
        const t = setTimeout(done, ms);
        waits.current.add(done);
      }),
    []
  );
  return { gen, pause };
}

interface Handlers {
  /** The server refused a save (409 closed or moved on, 401, 404): ask it where the sitting is. */
  onRefused: (attemptId: string, kind: FailKind) => void;
}

/**
 * Autosave of a sitting's quiz choices. A job stays queued until the server has taken it: a network
 * fault, 429 or 503 retries after 2 s, 4 s, 8 s, then every 8 s, and at once when the browser is back online.
 */
export function useAutosave(id: string, life: ReturnType<typeof useLife>, handlers: React.RefObject<Handlers>) {
  const [state, setState] = useState<SaveState>('idle');
  const queue = useRef<SaveQueue>({});
  const timer = useRef<number | undefined>(undefined);
  const flight = useRef<Promise<void> | null>(null);
  const idRef = useRef(id);

  useEffect(() => {
    idRef.current = id;
    queue.current = {};
    flight.current = null;
    setState('idle');
    return () => window.clearTimeout(timer.current);
  }, [id]);

  const run = useCallback(async () => {
    const mine = life.gen.current;
    const live = () => life.gen.current === mine && idRef.current === id;
    let failures = 0;
    for (let job = takeNext(queue.current); job && live(); job = takeNext(queue.current)) {
      queue.current = job.rest;
      setState('saving');
      const out = await saveAssessmentSection(id, job.kind, job.answers);
      if (!live()) return;
      if (out.ok) {
        failures = 0;
        continue;
      }
      if (out.kind !== 'error') {
        // 409: closed or moved on, or this section was already handed in. Nothing more to save.
        queue.current = {};
        handlers.current?.onRefused(id, out.kind);
        return;
      }
      queue.current = requeue(queue.current, job.kind, job.answers);
      setState('retrying');
      await life.pause(backoffMs(++failures));
    }
    if (live()) setState('saved');
  }, [id, life, handlers]);

  /** Start (or join) the save loop. Resolves when the queue is empty or the sitting moved on. */
  const flush = useCallback(() => {
    flight.current ??= run().finally(() => (flight.current = null));
    return flight.current;
  }, [run]);

  const queueAnswers = useCallback(
    (kind: SectionKind, answers: Choices) => {
      queue.current = queueSave(queue.current, kind, answers);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [flush]
  );

  /** These sections were handed in: whatever was waiting for them is moot. */
  const drop = useCallback((kinds: SectionKind[]) => {
    queue.current = dropKinds(queue.current, kinds);
  }, []);

  return { state, queueAnswers, flush, drop };
}
