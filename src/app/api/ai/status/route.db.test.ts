import { describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { PATCH } from './route';
import { NO_PARAMS, createUser, jsonRequest } from '@/test/db/helpers';
import { signInAs } from '@/test/db/session';

const patch = (body: unknown) => PATCH(jsonRequest('/api/ai/status', body), NO_PARAMS);

describe('PATCH /api/ai/status', () => {
  it('hides the text of a failing write behind a 500', async () => {
    signInAs(await createUser('ADMIN'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(prisma.aIConfig, 'upsert').mockRejectedValueOnce(new Error('table AIConfig column x'));

    const res = await patch({ temperature: 1 });

    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('AIConfig');
  });
});
