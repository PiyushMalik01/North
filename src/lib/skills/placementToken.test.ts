import { describe, expect, it } from 'vitest';
import { TOKEN_TTL_MS, signPlacement, verifyPlacement } from './placementToken';

const S = 'test-secret';
const T0 = 1_000_000;
const token = () => signPlacement('u1', 'n1', ['q1', 'q2'], T0, S);

describe('placement token', () => {
  it('returns the question ids for the right learner and node', () => {
    expect(verifyPlacement(token(), 'u1', 'n1', T0 + 1000, S)).toEqual(['q1', 'q2']);
  });

  it('refuses a tampered token', () => {
    const [body, sig] = token().split('.');
    const forged = Buffer.from(JSON.stringify({ u: 'u1', n: 'n1', q: ['q9'], t: T0 })).toString('base64url');
    expect(verifyPlacement(`${forged}.${sig}`, 'u1', 'n1', T0, S)).toBeNull();
    expect(verifyPlacement(`${body}.x${sig}`, 'u1', 'n1', T0, S)).toBeNull();
    expect(verifyPlacement('junk', 'u1', 'n1', T0, S)).toBeNull();
  });

  it('refuses an expired token', () => {
    expect(verifyPlacement(token(), 'u1', 'n1', T0 + TOKEN_TTL_MS + 1, S)).toBeNull();
  });

  it('refuses another learner, another node or another key', () => {
    expect(verifyPlacement(token(), 'u2', 'n1', T0, S)).toBeNull();
    expect(verifyPlacement(token(), 'u1', 'n2', T0, S)).toBeNull();
    expect(verifyPlacement(token(), 'u1', 'n1', T0, 'other')).toBeNull();
  });
});
