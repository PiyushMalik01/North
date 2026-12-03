/** A failed call to `/api/play/**`. `status` is 0 when the request never reached the server. */
export class PlayError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
  }
}

export async function playRequest<T>(url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: body === undefined && url.endsWith('/today') ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new PlayError(0, 'network');
  }
  if (!res.ok) throw new PlayError(res.status, 'http');
  return (await res.json()) as T;
}

/** What to tell the learner for each status, and whether trying again can help. */
export function describeError(error: PlayError): { text: string; retry: boolean } {
  switch (error.status) {
    case 0:
      return { text: 'Could not reach the server. Check your connection.', retry: true };
    case 401:
      return { text: 'Your session ended. Sign in again to carry on.', retry: false };
    case 404:
      return { text: 'This card is gone. Skip it to carry on.', retry: false };
    case 409:
      return { text: 'This card is out of step with the server. Try again.', retry: true };
    case 429:
      return { text: 'Too many tries in a short time. Wait a moment, then try again.', retry: true };
    default:
      return { text: 'Something went wrong on our side. Your answer was not lost; try again.', retry: true };
  }
}
