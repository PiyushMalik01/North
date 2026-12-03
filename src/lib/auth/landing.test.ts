import { describe, it, expect } from 'vitest';
import { landingPath, safeInternalPath, homeForRole } from './landing';

describe('homeForRole', () => {
  it('sends an admin to the admin surface', () => {
    expect(homeForRole('ADMIN')).toBe('/admin');
  });

  it('sends a teacher to the proof review queue', () => {
    expect(homeForRole('TEACHER')).toBe('/review');
  });

  it('sends everyone else to the student dashboard', () => {
    for (const role of ['STUDENT', 'RECRUITER', null, undefined, '']) {
      expect(homeForRole(role)).toBe('/dashboard');
    }
  });
});

describe('safeInternalPath', () => {
  it('accepts a plain internal path', () => {
    expect(safeInternalPath('/trace')).toBe('/trace');
    expect(safeInternalPath('/trace/course/c-cs50x?tab=1')).toBe('/trace/course/c-cs50x?tab=1');
  });

  it('rejects anything that can leave the origin', () => {
    for (const hostile of [
      '//evil.com',
      '/\\evil.com',
      'https://evil.com',
      'http://evil.com',
      '/\t/evil.com',
      '/\n/evil.com',
      '/a b',
      '/a\\b',
      'evil.com',
      '',
      null,
      undefined,
    ]) {
      expect(safeInternalPath(hostile)).toBeNull();
    }
  });

  it('rejects control characters the URL parser would strip into //host', () => {
    for (const hostile of ['/\t/evil.com', '/\n/evil.com', '/\r/evil.com', '/\u0000/evil.com']) {
      expect(safeInternalPath(hostile)).toBeNull();
    }
    expect(safeInternalPath('/x\\evil')).toBeNull();
  });

  it('never resolves to another origin', () => {
    for (const candidate of ['/\t/evil.com', '/%09/evil.com', '/trace', '/a/../b']) {
      const out = safeInternalPath(candidate);
      if (out) expect(new URL(out, 'https://north.app').origin).toBe('https://north.app');
    }
  });

  it('refuses to bounce back into the resolver', () => {
    expect(safeInternalPath('/after-login')).toBeNull();
    expect(safeInternalPath('/after-login?callbackUrl=%2Fadmin')).toBeNull();
  });
});

describe('landingPath', () => {
  it('defaults by role when there is no callbackUrl', () => {
    expect(landingPath('ADMIN', null)).toBe('/admin');
    expect(landingPath('STUDENT', null)).toBe('/dashboard');
  });

  it('honours an explicit internal destination over the role default', () => {
    expect(landingPath('ADMIN', '/trace')).toBe('/trace');
    expect(landingPath('STUDENT', '/huddle')).toBe('/huddle');
  });

  it('falls back to the role home when the callbackUrl is hostile', () => {
    expect(landingPath('ADMIN', '//evil.com')).toBe('/admin');
    expect(landingPath('STUDENT', 'https://evil.com')).toBe('/dashboard');
  });
});
