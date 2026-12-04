/**
 * One error envelope for every route handler.
 *
 * Handlers throw `HttpError` (or let a ZodError / Prisma error escape) and the
 * `route()` wrapper turns it into a correct status code plus a *generic* client
 * message. Internal detail is logged server-side against a correlation id and
 * never sent to the browser.
 */

import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const badRequest = (msg = 'Invalid request') => new HttpError(400, msg);
export const unauthorized = (msg = 'Authentication required') => new HttpError(401, msg);
export const forbidden = (msg = 'Not allowed') => new HttpError(403, msg);
export const notFound = (msg = 'Not found') => new HttpError(404, msg);
export const conflict = (msg = 'Already exists') => new HttpError(409, msg);
export const tooMany = (msg = 'Too many requests') => new HttpError(429, msg);

/** Prisma error codes we can map to a meaningful status without leaking detail. */
const PRISMA_STATUS: Record<string, [number, string]> = {
  P2002: [409, 'Already exists'],
  P2003: [400, 'Referenced record does not exist'],
  P2025: [404, 'Not found'],
};

function correlationId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function prismaCode(err: unknown): string | null {
  if (typeof err !== 'object' || err === null) return null;
  const code = (err as { code?: unknown }).code;
  return typeof code === 'string' && code.startsWith('P') ? code : null;
}

export interface ErrorBody {
  ok: false;
  error: string;
  /** Field-level messages, only ever produced from our own Zod schemas. */
  fields?: Record<string, string[]>;
  ref?: string;
}

export function errorResponse(err: unknown): NextResponse<ErrorBody> {
  if (err instanceof HttpError) {
    return NextResponse.json(
      {
        ok: false as const,
        error: err.message,
        ...(err.details ? { fields: err.details as Record<string, string[]> } : {}),
      },
      { status: err.status }
    );
  }

  if (err instanceof ZodError) {
    const fields: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || '_';
      (fields[key] ??= []).push(issue.message);
    }
    return NextResponse.json(
      { ok: false as const, error: 'Invalid request', fields },
      { status: 400 }
    );
  }

  const code = prismaCode(err);
  if (code && PRISMA_STATUS[code]) {
    const [status, message] = PRISMA_STATUS[code];
    return NextResponse.json({ ok: false as const, error: message }, { status });
  }

  // Anything else is ours to fix - log it with a ref, tell the client nothing.
  const ref = correlationId();
  console.error(`[api:${ref}]`, err);
  return NextResponse.json(
    { ok: false as const, error: 'Something went wrong', ref },
    { status: 500 }
  );
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response> | Response;

/**
 * Wrap a route handler so every throw becomes a well-formed response.
 * Use this instead of a bare `try { } catch { }` so failures are always logged.
 */
export function route<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (req: Request, ctx: C) => {
    try {
      return await handler(req, ctx);
    } catch (err) {
      return errorResponse(err);
    }
  };
}

/** Postgres text cannot hold a NUL character, so a string with one would fail later as a 500. */
function parseBody(text: string): unknown {
  let hasNul = false;
  let value: unknown;
  try {
    value = JSON.parse(text, (key, v) => {
      if (key.includes('\0') || (typeof v === 'string' && v.includes('\0'))) hasNul = true;
      return v;
    });
  } catch {
    throw badRequest('Body must be valid JSON');
  }
  if (hasNul) throw badRequest('Body must not contain NUL characters');
  return value;
}

/** Parse a JSON body, turning a malformed payload into a clean 400. */
export async function readJson(req: Request): Promise<unknown> {
  return parseBody(await req.text());
}

/** Like `readJson`, for endpoints whose body may be left out entirely. */
export async function readOptionalJson(req: Request): Promise<unknown> {
  const text = await req.text();
  if (!text.trim()) return {};
  return parseBody(text);
}
