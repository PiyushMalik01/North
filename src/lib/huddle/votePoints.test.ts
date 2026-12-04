import { describe, expect, it } from 'vitest';
import { allowedPoints } from './votePoints';
import { VOTE_GAIN_PER_DAY, VOTE_LOSS_PER_DAY } from './points';

describe('allowedPoints', () => {
  it('gives the vote its direction while the day has room', () => {
    expect(allowedPoints(1, { gained: 0, lost: 0 })).toBe(1);
    expect(allowedPoints(-1, { gained: 0, lost: 0 })).toBe(-1);
  });

  it('gives nothing once the day is used up, each way on its own', () => {
    expect(allowedPoints(1, { gained: VOTE_GAIN_PER_DAY, lost: 0 })).toBe(0);
    expect(allowedPoints(-1, { gained: VOTE_GAIN_PER_DAY, lost: 0 })).toBe(-1);
    expect(allowedPoints(-1, { gained: 0, lost: VOTE_LOSS_PER_DAY })).toBe(0);
  });

  it('gives nothing for a cleared vote', () => {
    expect(allowedPoints(0, { gained: 0, lost: 0 })).toBe(0);
  });
});
