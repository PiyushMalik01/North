import { describe, expect, it } from 'vitest';
import { canReplyAt, MAX_REPLY_DEPTH } from './depth';

describe('canReplyAt', () => {
  it('allows replies up to the last level and stops there', () => {
    expect([1, 2, 3].every(canReplyAt)).toBe(true);
    expect(canReplyAt(MAX_REPLY_DEPTH)).toBe(false);
  });
});
