import { describe, expect, it } from 'vitest';
import { seedAnswers } from './seedAnswers';

describe('seedAnswers', () => {
  it('uses the server saved choices when they fit', () => {
    expect(seedAnswers([1, null, 2], 3)).toEqual([1, null, 2]);
  });
  it('falls back to blanks when none, the wrong length, or malformed', () => {
    expect(seedAnswers(undefined, 2)).toEqual([null, null]);
    expect(seedAnswers([1], 2)).toEqual([null, null]);
    expect(seedAnswers(['a', 1], 2)).toEqual([null, null]);
  });
});
