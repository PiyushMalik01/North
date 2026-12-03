import { describe, expect, it } from 'vitest';

import { clock } from './sitting';

describe('clock', () => {
  it('reads m:ss, and h:mm:ss past an hour', () => {
    expect(clock(252_000)).toBe('4:12');
    expect(clock(0)).toBe('0:00');
    expect(clock(3_600_000 + 5 * 60_000 + 9_000)).toBe('1:05:09');
  });
});
