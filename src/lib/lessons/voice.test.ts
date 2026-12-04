import { describe, expect, it } from 'vitest';
import { explainMax, explainVia, joinSpeech, speechErrorText } from './voice';

describe('voice explain helpers', () => {
  it('sends voice only when speech filled the box', () => {
    expect(explainVia(true)).toBe('voice');
    expect(explainVia(false)).toBe('text');
    expect(explainMax(true)).toBe(400);
    expect(explainMax(false)).toBe(200);
  });
  it('keeps typed text, adds the words heard and respects the maximum', () => {
    expect(joinSpeech('  hello ', ' world ', 400)).toBe('hello world');
    expect(joinSpeech('', 'abc', 400)).toBe('abc');
    expect(joinSpeech('', 'a'.repeat(500), 400)).toHaveLength(400);
  });
  it('words every error and stays quiet on abort', () => {
    expect(speechErrorText('aborted')).toBeNull();
    expect(speechErrorText('not-allowed')).toMatch(/type/);
    expect(speechErrorText('weird')).toMatch(/type/);
  });
});
