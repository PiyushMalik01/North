import { describe, expect, it } from 'vitest';
import { isInternalLink } from './types';
import { splitIds } from './service';

describe('isInternalLink', () => {
  it.each(['/', '/skills/react', '/chart/timetable?day=2026-12-04', '/ping#top'])(
    'accepts %s',
    (link) => {
      expect(isInternalLink(link)).toBe(true);
    }
  );

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    'javascript:alert(1)',
    'skills/react',
    '/with space',
    '',
    `/${'a'.repeat(400)}`,
  ])('refuses %s', (link) => {
    expect(isInternalLink(link)).toBe(false);
  });
});

describe('splitIds', () => {
  it('sorts prefixed ids into their tables and drops the rest', () => {
    expect(splitIds(['n:1', 'a:2', 'ev-3', 'n:4', 'x:5'])).toEqual({
      personal: ['1', '4'],
      announcements: ['2'],
    });
  });
});
