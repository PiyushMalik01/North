import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const submit = () =>
  POST(
    jsonRequest('/api/grade', { challengeId: 'sum-array', source: 'function sumArray() {}' }),
    NO_PARAMS
  );

describe('POST /api/grade', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('refuses an anonymous caller before anything else', async () => {
    vi.stubEnv('GRADER_ENABLED', 'true');
    expect((await submit()).status).toBe(401);
  });

  it('runs nothing while the grader is switched off', async () => {
    vi.stubEnv('GRADER_ENABLED', '');
    signInAs(await createUser());
    const res = await submit();
    expect(res.status).toBe(503);
  });
});
