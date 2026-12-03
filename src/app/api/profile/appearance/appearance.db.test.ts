import { describe, expect, it } from 'vitest';
import { GET, PUT } from './route';
import { NO_PARAMS, createUser } from '@/test/db/helpers';
import { signInAs, signOut } from '@/test/db/session';

const put = (body: unknown) =>
  PUT(
    new Request('http://localhost/api/profile/appearance', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    NO_PARAMS
  );
const get = async () => (await GET(new Request('http://localhost'), NO_PARAMS)).json();

describe('/api/profile/appearance', () => {
  it('needs a session', async () => {
    signOut();
    expect((await put({ theme: 'dark' })).status).toBe(401);
  });

  it('starts on the cream look and keeps a choice for the next device', async () => {
    signInAs(await createUser());
    expect(await get()).toEqual({ theme: 'light', accent: 'ink' });
    expect(await (await put({ theme: 'dark' })).json()).toEqual({ theme: 'dark', accent: 'ink' });
    expect(await (await put({ accent: 'purple' })).json()).toEqual({
      theme: 'dark',
      accent: 'purple',
    });
    expect(await get()).toEqual({ theme: 'dark', accent: 'purple' });
  });

  it('refuses unknown values', async () => {
    signInAs(await createUser());
    expect((await put({ accent: 'red' })).status).toBe(400);
    expect((await put({ theme: 'sepia' })).status).toBe(400);
    expect((await put({})).status).toBe(400);
    expect((await put({ accent: 'blue', extra: 1 })).status).toBe(400);
  });
});
