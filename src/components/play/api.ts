import type { RoastLine } from '@/lib/play/roast';

/** A failed call to `/api/play/**`. `status` is 0 when the request never reached the server. */
export class PlayError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

export async function playRequest<T>(url: string, body?: unknown, method?: 'GET'): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: method ?? (body === undefined && /\/(today|oneshot|dailybug|speedboard|ranked|run)$/.test(url) ? 'GET' : 'POST'),
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      // A call that hangs is shown as a network failure, so it ends in a retry and never a spinner.
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new PlayError(0, 'network');
  }
  if (!res.ok) {
    // The server's own sentence, when it sent one: a 409 explains itself.
    const said = await res.json().then((b: { error?: unknown }) => b.error, () => undefined);
    throw new PlayError(res.status, typeof said === 'string' ? said : 'http');
  }
  return (await res.json()) as T;
}

export type PlayCall = 'load' | 'open' | 'answer' | 'issue' | 'ranked' | 'rankedStart' | 'run';

const WHAT: Record<PlayCall, string> = {
  load: 'load your Stack',
  open: 'open this card',
  answer: 'send your answer',
  issue: 'start this card',
  ranked: 'load your Ranked Set',
  rankedStart: 'start your Ranked Set',
  run: 'load the run for today',
};

/** What to tell the learner for each status and call, and whether trying again can help. */
export function describeError(
  error: PlayError,
  call: PlayCall,
  skippable = true
): { text: string; retry: boolean } {
  const what = WHAT[call];
  const kept = call === 'answer' ? ' Your answer was not lost.' : '';
  switch (error.status) {
    case 0:
      return { text: `Could not ${what}: no answer from the server. Check your connection.${kept}`, retry: true };
    case 401:
      return { text: 'Your session ended. Sign in again to carry on.', retry: false };
    case 404:
      if (call === 'ranked' || call === 'rankedStart' || call === 'run')
        return { text: `Could not ${what}: it was not found.`, retry: true };
      return call === 'load'
        ? { text: 'Could not find your Stack.', retry: true }
        : {
            text: skippable
              ? 'This card is gone. Skip it to carry on.'
              : 'This card is gone. Go back to the list and pick another.',
            retry: false,
          };
    case 409:
      return { text: `Could not ${what}: the card is out of step with the server.${kept}`, retry: true };
    case 429:
      return { text: `Too many tries in a short time. Wait a moment, then try again.${kept}`, retry: true };
    case 400:
      return { text: `The server did not accept that request to ${what}.`, retry: false };
    default:
      return { text: `Something went wrong on our side while trying to ${what}.${kept}`, retry: true };
  }
}

/** What to tell the learner when a plain read (the daily bug, the friends board) fails. */
export function readFault(error: PlayError, what: string): string {
  switch (error.status) {
    case 0:
      return `Could not load ${what}: no answer from the server. Check your connection.`;
    case 401:
      return 'Your session ended. Sign in again to carry on.';
    case 403:
      return `You cannot see ${what} right now.`;
    case 404:
      return `Could not find ${what}.`;
    case 429:
      return 'Too many requests, try again in a moment.';
    case 503:
      return `${what[0].toUpperCase()}${what.slice(1)} is switched off for now. Try again later.`;
    default:
      return `Something went wrong on our side while loading ${what}.`;
  }
}

export interface RoastDTO {
  lines: RoastLine[];
  clean: boolean;
  note?: string;
}

/** GET /api/roast for one of the learner's own passed submissions. */
export const fetchRoast = (submission: string) =>
  playRequest<RoastDTO>(`/api/roast?submission=${encodeURIComponent(submission)}`, undefined, 'GET');
