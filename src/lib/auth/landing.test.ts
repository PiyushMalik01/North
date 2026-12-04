import { describe, it, expect } from 'vitest';
import { landingPath, safeInternalPath, homeForRole } from './landing';

describe('homeForRole', () => {
  it('sends an admin to the admin surface', () => {
    expect(homeForRole('ADMIN')).toBe('/admin');
  });

  it('sends a recruiter to recruiter search', () => {
    expect(homeForRole('RECRUITER')).toBe('/recruit');
  });

  it('sends everyone else to the student dashboard', () => {
    for (const role of ['STUDENT', 'TEACHER', null, undefined, '']) {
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
