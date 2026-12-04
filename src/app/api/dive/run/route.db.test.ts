import { afterEach, describe, expect, it, vi } from 'vitest';
import { createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';
import { POST } from './route';

afterEach(() => {
  vi.unstubAllEnvs();
  signOut();
});

describe('POST /api/dive/run', () => {
  it('needs a signed-in learner', async () => {
    signOut();
    const r = await POST(
      jsonRequest('/api/dive/run', { language: 'python', source: 'print(1)' }),
      undefined as never
    );
    expect(r.status).toBe(401);
  });

  it('says plainly when the runner is off', async () => {
    vi.stubEnv('PISTON_URL', '');
    signInAs(await createUser());
    const r = await POST(
      jsonRequest('/api/dive/run', { language: 'python', source: 'print(1)' }),
      undefined as never
    );
    expect(r.status).toBe(503);
  });

  it('refuses an unknown language and oversized code', async () => {
    vi.stubEnv('PISTON_URL', 'http://127.0.0.1:9');
    signInAs(await createUser());
    const bad = await POST(
      jsonRequest('/api/dive/run', { language: 'ruby', source: 'puts 1' }),
      undefined as never
    );
    expect(bad.status).toBe(400);
    const big = await POST(
      jsonRequest('/api/dive/run', { language: 'python', source: 'x'.repeat(20_001) }),
      undefined as never
    );
    expect(big.status).toBe(400);
  });

  it('answers 503, not a verdict, when the runner cannot be reached', async () => {
    vi.stubEnv('PISTON_URL', 'http://127.0.0.1:9');
    signInAs(await createUser());
    const r = await POST(
      jsonRequest('/api/dive/run', { language: 'python', source: 'print(1)' }),
      undefined as never
    );
    expect(r.status).toBe(503);
  });
});
