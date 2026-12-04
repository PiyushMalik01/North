import { describe, expect, it } from 'vitest';
import { deriveState } from './state';

const t = (h: number) => new Date(Date.UTC(2027, 0, 1, h));
const c = (judgedAt: Date | null = null) => ({ opensAt: t(10), closesAt: t(20), judgedAt });

describe('deriveState', () => {
  it('walks upcoming, open, judging, closed', () => {
    expect(deriveState(c(), t(9))).toBe('upcoming');
    expect(deriveState(c(), t(10))).toBe('open');
    expect(deriveState(c(), t(19))).toBe('open');
    expect(deriveState(c(), t(20))).toBe('judging');
    expect(deriveState(c(t(21)), t(22))).toBe('closed');
  });
});
