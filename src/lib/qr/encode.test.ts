import { describe, expect, it } from 'vitest';
import { qrMatrix, qrPath } from './encode';

const rows = (m: boolean[][]) => m.map((r) => r.map((b) => (b ? '1' : '0')).join(''));

/**
 * The encoder was checked by decoding its output (every mask, several texts
 * including UTF-8 and up to version 8) with OpenCV's QR decoders. This file
 * pins one decoded result so any change to the encoding shows up here.
 */
const HELLO = [
  '111111101101001111111',
  '100000100110101000001',
  '101110100111101011101',
  '101110101001001011101',
  '101110101000101011101',
  '100000101011001000001',
  '111111101010101111111',
  '000000001111100000000',
  '100010111111011111001',
  '000111001011100101111',
  '101100101011001110010',
  '111001000100011010000',
  '001011100100111000110',
  '000000001110111001011',
  '111111101100110001010',
  '100000100001100100010',
  '101110101001001110101',
  '101110100001100001011',
  '101110100111001111000',
  '100000100100011000000',
  '111111101000111110101',
];

describe('qrMatrix', () => {
  it('matches a decoded reference symbol', () => {
    expect(rows(qrMatrix('HELLO'))).toEqual(HELLO);
  });

  it('picks the smallest version that fits, at level M', () => {
    expect(qrMatrix('x'.repeat(14))).toHaveLength(21); // version 1 holds 14 bytes
    expect(qrMatrix('x'.repeat(15))).toHaveLength(25);
    expect(qrMatrix('x'.repeat(42))).toHaveLength(29); // version 3 holds 42 bytes
    expect(qrMatrix('x'.repeat(43))).toHaveLength(33);
    expect(qrMatrix('x'.repeat(213))).toHaveLength(57); // version 10
    expect(() => qrMatrix('x'.repeat(214))).toThrow();
  });

  it('draws the three finder patterns', () => {
    const m = qrMatrix('https://north.app/u/aanya');
    const n = m.length;
    for (const [x, y] of [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ]) {
      expect(m[y][x]).toBe(true);
      expect(m[y + 1][x + 1]).toBe(false);
      expect(m[y + 3][x + 3]).toBe(true);
    }
  });

  it('turns the modules into an SVG path inside the quiet zone', () => {
    const d = qrPath(
      [
        [true, false],
        [false, true],
      ],
      4
    );
    expect(d).toBe('M4 4h1v1h-1zM5 5h1v1h-1z');
  });
});
