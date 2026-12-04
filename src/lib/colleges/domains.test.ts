import { describe, expect, it } from 'vitest';
import { domainCandidates, normalizeDomain } from './domains';

describe('normalizeDomain', () => {
  it('lowercases and strips a leading @ and trailing dot', () => {
    expect(normalizeDomain(' @IITB.ac.in. ')).toBe('iitb.ac.in');
  });
  it('refuses things that are not domains', () => {
    for (const bad of ['', 'localhost', 'a..b', 'a b.com', 'x@y.com', '-.']) expect(normalizeDomain(bad)).toBeNull();
  });
});

describe('domainCandidates', () => {
  it('lists the host and its parents, never the bare top level', () => {
    expect(domainCandidates('A@cse.IITB.ac.in')).toEqual(['cse.iitb.ac.in', 'iitb.ac.in', 'ac.in']);
  });
  it('is empty for a malformed email', () => {
    expect(domainCandidates('nobody')).toEqual([]);
    expect(domainCandidates('a@b')).toEqual([]);
  });
});
