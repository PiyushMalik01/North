'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/** A failed call. `status` is 0 when the request never reached the server. */
export class PerchError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Field messages of a 400, by field path. */
    readonly fields?: Record<string, string[]>
  ) {
    super(message);
  }
}

export async function perchRequest<T>(
  url: string,
  init: { method?: string; body?: unknown; signal?: AbortSignal } = {}
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: init.method ?? 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      // A call that hangs ends as a network failure with a retry, never a spinner.
      signal: init.signal ? AbortSignal.any([init.signal, AbortSignal.timeout(15_000)]) : AbortSignal.timeout(15_000),
    });
  } catch {
    throw new PerchError(0, 'network');
  }
  if (!res.ok) {
    const body = await res.json().then((b: { error?: unknown; fields?: Record<string, string[]> }) => b, () => undefined);
    throw new PerchError(res.status, typeof body?.error === 'string' ? body.error : '', body?.fields);
  }
  return (await res.json()) as T;
}

const FIELD_LABEL: Record<string, string> = {
  title: 'Title', brief: 'Brief', repoUrl: 'Repository link', demoUrl: 'Demo link', note: 'Note', closesAt: 'Closes', opensAt: 'Opens',
  host: 'Run by', blurb: 'What it is', startsAt: 'Starts', endsAt: 'Ends', url: 'Link', location: 'Where', capacity: 'Places', prize: 'Prize',
  collegeSlug: 'College slug', remindAt: 'Reminder', kind: 'Type', body: 'Message'
};

/** What to tell the learner. The server's own sentence is used where it is written for people (400, 403, 404, 409). */
export function describe(error: unknown, what: string): string {
  const status = error instanceof PerchError ? error.status : 0;
  const said = error instanceof PerchError ? error.message : '';
  const field = error instanceof PerchError ? Object.entries(error.fields ?? {})[0] : undefined;
  const label = field && FIELD_LABEL[field[0]];
  if (status === 400 && field?.[0] === '_') return `${said || 'Invalid request'}: ${field[1][0]}`;
  if (status === 400 && field && label) return `${said || 'Invalid request'}: ${label} - ${field[1][0]}`;
  if (status === 0) return `Could not ${what}: no answer from the server. Check your connection.`;
  if (status === 401) return 'Your session ended. Sign in again to carry on.';
  if (status === 429) return 'Too many requests, try again in a moment.';
  if (status === 503) return `Could not ${what}: the service is busy. Try again in a moment.`;
  if (status >= 500) return `Something went wrong on our side while trying to ${what}.`;
  return said || `Could not ${what}.`;
}

/**
 * GET a url. Data belongs to the url that asked for it, so a switch of url shows a loading state
 * (never the old list) and an answer to an older url is dropped. `url` null means idle.
 */
export function useLoad<T>(url: string | null) {
  const [res, setRes] = useState<{ url: string; data?: T; error?: PerchError } | null>(null);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!url) return;
    const ctl = new AbortController();
    perchRequest<T>(url, { signal: ctl.signal }).then(
      (data) => setRes({ url, data }),
      (error: unknown) => {
        if (ctl.signal.aborted) return;
        setRes((prev) => ({
          url,
          data: prev?.url === url ? prev.data : undefined,
          error: error instanceof PerchError ? error : new PerchError(0, 'network'),
        }));
      }
    );
    return () => ctl.abort();
  }, [url, tries]);

  const mine = url && res?.url === url ? res : null;
  const reload = useCallback(() => {
    setRes((prev) => (prev ? { ...prev, error: undefined } : prev));
    setTries((n) => n + 1);
  }, []);
  return {
    data: mine?.data ?? null,
    error: mine?.error ?? null,
    loading: !!url && !mine?.data && !mine?.error,
    reload,
  };
}

/** One write at a time per panel: `busy` disables the buttons, `error` is the sentence to show. */
export function useWrite(onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  const run = useCallback(
    async (what: string, url: string, method: string, body?: unknown): Promise<boolean> => {
      if (running.current) return false;
      running.current = true;
      setBusy(true);
      setError(null);
      try {
        await perchRequest(url, { method, body });
        onDone();
        return true;
      } catch (e) {
        setError(describe(e, what));
        // The server may have moved on (404, 409): show its state, not ours.
        onDone();
        return false;
      } finally {
        running.current = false;
        setBusy(false);
      }
    },
    [onDone]
  );
  return { busy, error, run, clear: () => setError(null) };
}
