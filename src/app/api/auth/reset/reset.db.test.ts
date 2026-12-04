import { describe, expect, it, vi } from 'vitest';
import bcrypt from 'bcryptjs';

const pending: Promise<unknown>[] = [];
vi.mock('next/server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('next/server')>();
  return { ...actual, after: (fn: () => Promise<unknown>) => void pending.push(fn()) };
});
vi.mock('@/lib/auth', async () => {
  const { currentSession } = await import('@/test/db/session');
  return {
    auth: async () => currentSession(),
    normalizeEmail: (e: string) => e.trim().toLowerCase(),
  };
});

import { POST as forgot } from '../forgot/route';
import { POST as reset } from './route';
import { prisma } from '@/lib/prisma';
import { outbox } from '@/lib/email/transport';
import { completeReset, hashToken, requestReset } from '@/lib/auth/reset';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';

const ask = (email: string) => forgot(jsonRequest('http://localhost/api/auth/forgot', { email }), NO_PARAMS);
const spend = (token: string, password: string) =>
  reset(jsonRequest('http://localhost/api/auth/reset', { token, password }), NO_PARAMS);

async function flush() {
  await Promise.all(pending.splice(0));
}

function tokenFromOutbox(to: string): string {
  const mail = [...outbox].reverse().find((m) => m.to === to);
  const match = mail?.text.match(/token=([A-Za-z0-9_-]{43})/);
  if (!match) throw new Error('no reset email');
  return match[1];
}

describe('forgot password', () => {
  it('answers the same for a known and an unknown email, and mails only the known one', async () => {
    const user = await createUser();
    const before = outbox.length;

    const known = await ask(user.email.toUpperCase());
    const unknown = await ask('nobody@example.com');
    await flush();

    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(await known.json()).toEqual(await unknown.json());
    expect(outbox.length).toBe(before + 1);
    expect(outbox.at(-1)?.to).toBe(user.email);
    // Only the hash is stored.
    const rows = await prisma.passwordReset.findMany({ where: { userId: user.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].tokenHash).toBe(hashToken(tokenFromOutbox(user.email)));
  });

  it('sets the password once, and records when it changed', async () => {
    const user = await createUser();
    await ask(user.email);
    await flush();
    const token = tokenFromOutbox(user.email);

    const ok = await spend(token, 'a-brand-new-pass');
    expect(ok.status).toBe(200);
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(await bcrypt.compare('a-brand-new-pass', row.password!)).toBe(true);
    expect(row.passwordChangedAt).not.toBeNull();

    const again = await spend(token, 'another-pass-123');
    expect(again.status).toBe(400);
  });

  it('replaces an earlier link when asked again', async () => {
    const user = await createUser();
    const first = await requestReset(user.email);
    const second = await requestReset(user.email);
    expect(await completeReset(first!, 'password-one')).toBe('invalid');
    expect(await completeReset(second!, 'password-two')).toBe('ok');
  });

  it('refuses an expired link and a suspended account', async () => {
    const user = await createUser();
    const token = await requestReset(user.email);
    await prisma.passwordReset.updateMany({
      where: { userId: user.id },
      data: { createdAt: new Date(Date.now() - 3_600_000), expiresAt: new Date(Date.now() - 1000) },
    });
    expect(await completeReset(token!, 'password-late')).toBe('invalid');

    await prisma.user.update({ where: { id: user.id }, data: { status: 'SUSPENDED' } });
    expect(await requestReset(user.email)).toBeNull();
  });

  it('spends a link once when two requests race', async () => {
    const user = await createUser();
    const token = await requestReset(user.email);
    const results = await Promise.all([completeReset(token!, 'race-one-pass'), completeReset(token!, 'race-two-pass')]);
    expect(results.filter((r) => r === 'ok')).toHaveLength(1);
  });

  it('rejects a malformed token without touching the database', async () => {
    const res = await spend('short', 'whatever-pass');
    expect(res.status).toBe(400);
  });
});
