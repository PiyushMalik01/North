import { describe, expect, it } from 'vitest';
import { CODE_HIDDEN, cutLongCode } from './nor-mode';

describe('cutLongCode', () => {
  it('keeps prose and short blocks', () => {
    const t = 'Try this:\n```js\nlet a = 1;\nlet b = 2;\nlet c = 3;\n```\nWhat happens?';
    expect(cutLongCode(t)).toBe(t);
  });

  it('replaces a block longer than three lines', () => {
    const t = 'Here:\n```js\n1\n2\n3\n4\n```\nDone.';
    expect(cutLongCode(t)).toBe(`Here:\n${CODE_HIDDEN}\nDone.`);
  });

  it('cuts a block the reply never closed', () => {
    expect(cutLongCode('a\n```py\n1\n2\n3\n4\n5')).toBe(`a\n${CODE_HIDDEN}`);
  });

  it('handles tilde fences and several blocks independently', () => {
    const t = '~~~\n1\n2\n3\n4\n~~~\n```\nx\n```';
    expect(cutLongCode(t)).toBe(`${CODE_HIDDEN}\n\`\`\`\nx\n\`\`\``);
  });

  it('is not closed early by a shorter, longer-info or other-character fence', () => {
    const nl = String.fromCharCode(10);
    const inner = ['````md', '```js', '1', '2', '```', 'x', '````'].join(nl);
    expect(cutLongCode(inner)).toBe(CODE_HIDDEN);
    const tilde = ['~~~', '1', '2', '```', '3', '~~~', 'after'].join(nl);
    expect(cutLongCode(tilde)).toBe(CODE_HIDDEN + nl + 'after');
    const info = ['```', '1', '2', '3', '```js', '5', '```'].join(nl);
    expect(cutLongCode(info)).toBe(CODE_HIDDEN);
  });
});
