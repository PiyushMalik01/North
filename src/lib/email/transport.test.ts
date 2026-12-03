import { afterEach, describe, expect, it, vi } from 'vitest';
import { logTransport, outbox, resendTransport, transportFromEnv } from './transport';

const msg = { to: 'a@b.dev', subject: 'Hi', text: 'Hello', html: '<p>Hello</p>' };

describe('email transport', () => {
  afterEach(() => vi.restoreAllMocks());

  it('falls back to the log transport without a provider', () => {
    expect(transportFromEnv({}).name).toBe('log');
    expect(transportFromEnv({ RESEND_API_KEY: 'k' }).name).toBe('log');
    expect(transportFromEnv({ RESEND_API_KEY: 'k', EMAIL_FROM: 'North <n@x.dev>' }).name).toBe(
      'resend'
    );
  });

  it('records what the log transport sends', async () => {
    vi.spyOn(console, 'info').mockImplementation(() => {});
    await logTransport.send(msg);
    expect(outbox.at(-1)).toEqual(msg);
  });

  it('posts to Resend and throws when refused', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: 'abc' }), { status: 200 }))
      .mockResolvedValueOnce(new Response('{}', { status: 422 }));
    const t = resendTransport('key', 'North <n@x.dev>');
    expect(await t.send(msg)).toBe('abc');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init?.headers as Record<string, string>).Authorization).toBe('Bearer key');
    await expect(t.send(msg)).rejects.toThrow('resend 422');
  });
});
