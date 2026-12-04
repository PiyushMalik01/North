import { describe, expect, it } from 'vitest';
import { decodeCursor, encodeCursor } from './cursor';

describe('doubt cursor', () => {
  it('round trips', () => {
    const c = { at: new Date(1760000000123), id: 'clx9abc' };
    expect(decodeCursor(encodeCursor(c))).toEqual(c);
  });

  it('rejects malformed input with a 400', () => {
    for (const bad of ['', '!!!', 'bm90LWEtY3Vyc29y', Buffer.from('abc:def').toString('base64url'), Buffer.from('99999999999999:x y').toString('base64url')]) {
      expect(() => decodeCursor(bad)).toThrowError(expect.objectContaining({ status: 400 }));
    }
  });
});
