import { describe, it, expect } from 'vitest';
import { BONUS_XP, normalizeProofUrl } from './rules';

describe('proof links', () => {
  it('treats cosmetic variations of one link as the same proof', () => {
    const a = normalizeProofUrl('https://www.GitHub.com/user/repo/pull/12/');
    const b = normalizeProofUrl('https://github.com/user/repo/pull/12?tab=files#diff');
    expect(a).toBe(b);
  });

  it('keeps genuinely different work apart', () => {
    expect(normalizeProofUrl('https://github.com/u/r/pull/12')).not.toBe(
      normalizeProofUrl('https://github.com/u/r/pull/13')
    );
  });
});

describe('bonus xp', () => {
  it('pays a fixed, positive amount for every category', () => {
    for (const xp of Object.values(BONUS_XP)) expect(xp).toBeGreaterThan(0);
  });
});
