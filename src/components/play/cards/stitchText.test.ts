import { describe, expect, it } from 'vitest';
import { stitchText } from './stitchText';

describe('stitchText', () => {
  it('counts the trimmed text against 40 to 600', () => {
    expect(stitchText(`  ${'a'.repeat(39)}  `).ok).toBe(false);
    expect(stitchText(`  ${'a'.repeat(40)}  `)).toMatchObject({ ok: true, length: 40 });
    expect(stitchText('a'.repeat(600)).ok).toBe(true);
    expect(stitchText('a'.repeat(601)).ok).toBe(false);
  });
  it('treats whitespace only as empty', () => {
    expect(stitchText(' \n\t ')).toMatchObject({ ok: false, length: 0, text: '' });
  });
  it('says how far off it is', () => {
    expect(stitchText('abc').hint).toContain('37 more');
    expect(stitchText('a'.repeat(605)).hint).toContain('5 too many');
  });
});
