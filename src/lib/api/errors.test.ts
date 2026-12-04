import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { HttpError, badRequest, errorResponse, forbidden, readJson, readOptionalJson, route, unauthorized } from './errors';

async function body(res: Response) {
  return (await res.json()) as { ok: false; error: string; fields?: Record<string, string[]>; ref?: string };
}

describe('errorResponse', () => {
  it('maps an HttpError to its own status and message', async () => {
    const res = errorResponse(unauthorized());
    expect(res.status).toBe(401);
    expect((await body(res)).error).toBe('Authentication required');
  });

  it('turns a ZodError into a 400 with per-field messages', async () => {
    const schema = z.object({ email: z.email() });
    const parsed = schema.safeParse({ email: 'nope' });
    const res = errorResponse(parsed.error);
    expect(res.status).toBe(400);
    const payload = await body(res);
    expect(payload.error).toBe('Invalid request');
    expect(payload.fields?.email?.[0]).toBeTruthy();
  });

  it('maps known Prisma error codes without leaking driver detail', async () => {
    const res = errorResponse({ code: 'P2002', message: 'Unique constraint failed on User_email_key' });
    expect(res.status).toBe(409);
    const payload = await body(res);
    expect(payload.error).toBe('Already exists');
    expect(JSON.stringify(payload)).not.toContain('User_email_key');
  });

  it('maps a missing record to 404 and a bad foreign key to 400', () => {
    expect(errorResponse({ code: 'P2025' }).status).toBe(404);
    expect(errorResponse({ code: 'P2003' }).status).toBe(400);
  });

  it('never relays an unexpected error message to the client', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = errorResponse(new Error('postgresql://user:hunter2@db.internal:5432/north'));
    expect(res.status).toBe(500);

    const payload = await body(res);
    expect(payload.error).toBe('Something went wrong');
    expect(JSON.stringify(payload)).not.toContain('hunter2');
    // …but it is logged server-side against a correlation id.
    expect(payload.ref).toMatch(/^[a-z0-9]+$/);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('route', () => {
  it('passes a successful response through untouched', async () => {
    const handler = route(async () => new Response('ok', { status: 201 }));
    const res = await handler(new Request('https://north.test/'), undefined);
    expect(res.status).toBe(201);
  });

  it('converts a thrown HttpError into a response', async () => {
    const handler = route(async () => {
      throw forbidden('Admin access required');
    });
    const res = await handler(new Request('https://north.test/'), undefined);
    expect(res.status).toBe(403);
    expect((await body(res)).error).toBe('Admin access required');
  });

  it('converts a thrown validation error into a 400', async () => {
    const handler = route(async () => {
      throw badRequest('Body must be valid JSON');
    });
    const res = await handler(new Request('https://north.test/'), undefined);
    expect(res.status).toBe(400);
  });

  it('catches anything else as a logged 500', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const handler = route(async () => {
      throw new TypeError('undefined is not a function');
    });
    const res = await handler(new Request('https://north.test/'), undefined);
    expect(res.status).toBe(500);
    expect((await body(res)).error).toBe('Something went wrong');
    spy.mockRestore();
  });
});

describe('HttpError helpers', () => {
  it('carry the right status codes', () => {
    expect(new HttpError(418, 'teapot').status).toBe(418);
    expect(unauthorized().status).toBe(401);
    expect(forbidden().status).toBe(403);
    expect(badRequest().status).toBe(400);
  });
});

describe('readJson and readOptionalJson', () => {
  const req = (body: string) => new Request('http://x/', { method: 'POST', body });

  it('parse a valid body', async () => {
    await expect(readJson(req('{"a":["b"]}'))).resolves.toEqual({ a: ['b'] });
    await expect(readOptionalJson(req('  '))).resolves.toEqual({});
  });

  it('refuse malformed JSON and an empty required body with a 400', async () => {
    await expect(readJson(req('{'))).rejects.toMatchObject({ status: 400 });
    await expect(readJson(req(''))).rejects.toMatchObject({ status: 400 });
  });

  it('refuse a NUL character in any string or key, however deep', async () => {
    for (const body of ['{"t":"a\u0000b"}', '{"a":{"b":["x","\u0000"]}}', '{"k\u0000":1}']) {
      await expect(readJson(req(body))).rejects.toMatchObject({ status: 400 });
      await expect(readOptionalJson(req(body))).rejects.toMatchObject({ status: 400 });
    }
  });
});
