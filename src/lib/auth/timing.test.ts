import bcrypt from 'bcryptjs';
import { describe, expect, it } from 'vitest';
import { PLACEHOLDER_PASSWORD_HASH } from './timing';

describe('PLACEHOLDER_PASSWORD_HASH', () => {
  it('is a well-formed bcrypt hash, so comparing against it does real work', () => {
    expect(PLACEHOLDER_PASSWORD_HASH).toHaveLength(60);
    expect(bcrypt.getRounds(PLACEHOLDER_PASSWORD_HASH)).toBe(12);
  });

  it('never matches a password', async () => {
    expect(await bcrypt.compare('password', PLACEHOLDER_PASSWORD_HASH)).toBe(false);
    expect(await bcrypt.compare('', PLACEHOLDER_PASSWORD_HASH)).toBe(false);
  });
});
