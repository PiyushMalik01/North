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
  it('cuts on code points, never inside an emoji', () => {
    const out = joinSpeech('', '\u{1F600}'.repeat(5), 3);
    expect(Array.from(out)).toHaveLength(3);
    expect(out).toBe('\u{1F600}'.repeat(3));
  });
  it('words every error and stays quiet on abort', () => {
    expect(speechErrorText('aborted')).toBeNull();
    expect(speechErrorText('not-allowed')).toMatch(/type/);
    expect(speechErrorText('weird')).toMatch(/type/);
    for (const c of ['no-speech', 'network', 'audio-capture', 'service-not-allowed'])
      expect(speechErrorText(c)).toMatch(/type/);
    expect(speechErrorText('network')).toMatch(/connection/);
    expect(speechErrorText('audio-capture')).toMatch(/microphone/);
    expect(speechErrorText('service-not-allowed')).toMatch(/blocked/);
  });
});
