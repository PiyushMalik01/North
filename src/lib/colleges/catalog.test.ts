import { describe, expect, it } from 'vitest';
import { slugify, vetDomain } from '@/lib/colleges/catalog';

describe('slugify', () => {
  it('lowercases and hyphenates', () => {
    expect(slugify('  IIT Bombay (Powai)! ')).toBe('iit-bombay-powai');
  });
  it('falls back when nothing is left', () => {
    expect(slugify('!!!')).toBe('college');
  });
});

describe('vetDomain', () => {
  it('accepts a college domain', () => expect(vetDomain('@IITB.ac.in')).toBe('iitb.ac.in'));
  it.each(['gmail.com', 'ac.in', 'edu', 'localhost', 'a b.com'])('refuses %s', (d) => {
    expect(() => vetDomain(d)).toThrow();
  });
});
