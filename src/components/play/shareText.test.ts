import { describe, expect, it } from 'vitest';
import { shareTextOf } from './shareText';

const base = { number: 7, maxTries: 4 };

describe('shareTextOf', () => {
  it('uses the server text as it is', () => {
    expect(shareTextOf({ ...base, state: 'solved', guesses: [], share: 'North #7 2/4\nAB' })).toBe('North #7 2/4\nAB');
  });
  it('builds a win with a green square for the right guess', () => {
    const guesses = [{ text: 'a', correct: false }, { text: 'b', correct: true }];
    expect(shareTextOf({ ...base, state: 'solved', guesses })).toBe('North #7 2/4\n⬛\u{1F7E9}');
  });
  it('builds a loss as X with only black squares', () => {
    const guesses = Array.from({ length: 4 }, () => ({ text: 'a', correct: false }));
    expect(shareTextOf({ ...base, state: 'failed', guesses })).toBe('North #7 X/4\n⬛⬛⬛⬛');
  });
});
