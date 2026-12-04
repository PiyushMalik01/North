import { describe, expect, it } from 'vitest';
import { isNewer, parseStreamKey, streamKey } from './stream-key';

describe('stream key', () => {
  const p = { at: new Date('2026-12-04T10:00:00.000Z'), id: 'cabc123' };

  it('round-trips', () => {
    expect(parseStreamKey(streamKey(p))).toEqual(p);
  });

  it('rejects anything else', () => {
    for (const bad of [null, '', 'x', '2026-12-04|a', `${p.at.toISOString()}|a b`, `${p.at.toISOString()}|`]) {
      expect(parseStreamKey(bad)).toBeNull();
    }
  });

  it('orders by time, then id', () => {
    expect(isNewer({ ...p, at: new Date(p.at.getTime() + 1) }, p)).toBe(true);
    expect(isNewer({ ...p, id: 'cabc124' }, p)).toBe(true);
    expect(isNewer(p, p)).toBe(false);
    expect(isNewer({ ...p, at: new Date(p.at.getTime() - 1) }, p)).toBe(false);
    expect(isNewer(p, null)).toBe(true);
  });
});
