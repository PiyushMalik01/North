import { describe, expect, it } from 'vitest';
import { normaliseUsername, usernameProblem } from './username';

describe('usernames', () => {
  it.each(['aanya', 'dev_42', 'abc'])('accepts %s', (n) => expect(usernameProblem(n)).toBeNull());
  it.each(['ab', 'has space', 'Upper', 'dash-ed', 'a'.repeat(25), 'admin', 'north', '../etc'])(
    'refuses %s',
    (n) => expect(usernameProblem(n)).not.toBeNull()
  );
  it('normalises case and space', () => expect(normaliseUsername('  Aanya_K ')).toBe('aanya_k'));
});
