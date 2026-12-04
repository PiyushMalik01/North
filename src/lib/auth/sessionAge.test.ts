import { describe, expect, it } from 'vitest';
import { issuedBeforePasswordChange } from './sessionAge';

describe('issuedBeforePasswordChange', () => {
  const changed = new Date('2026-12-04T10:00:00.700Z');
  const changedSec = Math.floor(changed.getTime() / 1000);

  it('drops a session issued before the change', () => {
    expect(issuedBeforePasswordChange(changedSec - 1, changed)).toBe(true);
  });

  it('keeps a session issued in the same second or later', () => {
    expect(issuedBeforePasswordChange(changedSec, changed)).toBe(false);
    expect(issuedBeforePasswordChange(changedSec + 5, changed)).toBe(false);
  });

  it('keeps every session when the password never changed', () => {
    expect(issuedBeforePasswordChange(changedSec - 100, null)).toBe(false);
  });

  it('keeps a token without iat (the first call at sign-in)', () => {
    expect(issuedBeforePasswordChange(undefined, changed)).toBe(false);
  });
});
