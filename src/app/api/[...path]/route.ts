import { errorResponse, notFound } from '@/lib/api/errors';

/**
 * Catch-all for unmatched `/api/*` paths.
 *
 * Without it an unknown API path falls through to the App Router page tree and
 * answers a full HTML document with HTTP 200 - so a typo in a fetch URL looked
 * like a success to the caller. Static segments take precedence in Next's
 * router, so every real handler still wins over this.
 */
function miss(): Response {
  return errorResponse(notFound('No such endpoint'));
}

export const GET = miss;
export const POST = miss;
export const PUT = miss;
export const PATCH = miss;
export const DELETE = miss;
export const HEAD = miss;
export const OPTIONS = miss;
