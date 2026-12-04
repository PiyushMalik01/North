import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(toCsv([{ a: 'x,y', b: 'say "hi"' }], ['a', 'b'])).toBe('a,b\r\n"x,y","say ""hi"""\r\n');
  });
  it('defuses formulas', () => {
    expect(toCsv([{ a: '=SUM(A1)' }], ['a'])).toBe("a\r\n'=SUM(A1)\r\n");
  });
  it('writes empty for null', () => {
    expect(toCsv([{ a: null, b: 3 }], ['a', 'b'])).toBe('a,b\r\n,3\r\n');
  });
});
