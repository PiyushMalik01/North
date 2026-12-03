import { describe, expect, it } from 'vitest';
import { parseNorMessage } from '@/lib/onboarding/norPrompt';

describe('parseNorMessage', () => {
  it('reads the gap a question asks about and hides the tag', () => {
    const p = parseNorMessage('what do you want to build first?\n[opt:web|apps]\n[ask:focus]');
    expect(p).toEqual({
      text: 'what do you want to build first?',
      options: ['web', 'apps'],
      done: false,
      ask: 'interestFocus',
    });
    expect(parseNorMessage('when?\n[ask:timeline]').ask).toBe('timeline');
    expect(parseNorMessage('built before?\n[ASK:Level]').ask).toBe('level');
  });

  it('stores nothing for an untagged, unknown or half-streamed tag, and never shows it', () => {
    expect(parseNorMessage('nice, you are set.\n[done]')).toMatchObject({ ask: null, done: true });
    expect(parseNorMessage('hm\n[ask:salary]')).toEqual({ text: 'hm', options: [], done: false, ask: null });
    expect(parseNorMessage('hm\n[ask:fo').text).toBe('hm');
    expect(parseNorMessage('hm\n[as').text).toBe('hm');
  });
});
