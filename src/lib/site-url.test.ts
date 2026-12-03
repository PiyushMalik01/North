import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { siteUrl } from './site-url';

const KEYS = ['NEXT_PUBLIC_APP_URL', 'VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_URL'] as const;

let saved: Record<string, string | undefined>;

beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  for (const k of KEYS) delete process.env[k];
});

afterEach(() => {
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe('siteUrl', () => {
  it('uses an explicitly configured domain', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://north.dev';
    expect(siteUrl()).toBe('https://north.dev');
  });

  it('prefers the configured domain over Vercel s', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://north.dev';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'north.vercel.app';
    expect(siteUrl()).toBe('https://north.dev');
  });

  it('falls back to the production domain when the configured value is localhost', () => {
    // The bug: a deployment inheriting the developer's localhost value published
    // a sitemap of links nobody outside that machine could open.
    process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3000';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'north.vercel.app';
    expect(siteUrl()).toBe('https://north.vercel.app');
  });

  it('falls back to the production domain when nothing is configured', () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'north.vercel.app';
    expect(siteUrl()).toBe('https://north.vercel.app');
  });

  it('uses the per-deployment host on a preview, where there is no production domain', () => {
    process.env.VERCEL_URL = 'north-abc123.vercel.app';
    expect(siteUrl()).toBe('https://north-abc123.vercel.app');
  });

  it('prefers the stable production domain over the per-deployment host', () => {
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'north.vercel.app';
    process.env.VERCEL_URL = 'north-abc123.vercel.app';
    expect(siteUrl()).toBe('https://north.vercel.app');
  });

  it('keeps localhost when actually running locally', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'http://localhost:3011';
    expect(siteUrl()).toBe('http://localhost:3011');
  });

  it('defaults to the conventional dev port with nothing set at all', () => {
    expect(siteUrl()).toBe('http://localhost:3000');
  });

  it('treats 127.0.0.1 the same as localhost', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'http://127.0.0.1:3000';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'north.vercel.app';
    expect(siteUrl()).toBe('https://north.vercel.app');
  });

  it('treats an unparseable value as absent rather than emitting it', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'not a url';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'north.vercel.app';
    expect(siteUrl()).toBe('https://north.vercel.app');
  });

  it('never emits a trailing slash, so callers can append a path', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://north.dev/';
    expect(siteUrl()).toBe('https://north.dev');
    expect(`${siteUrl()}/sitemap.xml`).toBe('https://north.dev/sitemap.xml');
  });
});
