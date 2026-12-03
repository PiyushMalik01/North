import { describe, expect, it, vi } from 'vitest';
import { PATCH } from './route';
import { DEFAULT_FLAGS } from '@/lib/platform/flag-definitions';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const patch = (body: unknown) => PATCH(jsonRequest('/api/admin/flags', body), NO_PARAMS);

describe('PATCH /api/admin/flags', () => {
  it('refuses a student', async () => {
    signInAs(await createUser());
    expect((await patch({ key: DEFAULT_FLAGS[0].key, enabled: false })).status).toBe(403);
  });

  it('switches a known flag off', async () => {
    signInAs(await createUser('ADMIN'));
    const key = DEFAULT_FLAGS[0].key;
    const res = await patch({ key, enabled: false });
    expect(res.status).toBe(200);
    const { flags } = await res.json();
    expect(flags.find((f: { key: string }) => f.key === key).enabled).toBe(false);
  });

  it('answers 400, not 500, for an unknown flag', async () => {
    signInAs(await createUser('ADMIN'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await patch({ key: 'no-such-flag', enabled: true })).status).toBe(400);
  });
});
