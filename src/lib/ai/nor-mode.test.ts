import { describe, expect, it } from 'vitest';
import { CODE_HIDDEN, cutLongCode } from './nor-mode';

describe('cutLongCode', () => {
  it('cuts a long indented code run but not short ones or nested lists', () => {
    const nl = String.fromCharCode(10);
    const join = (...l: string[]) => l.join(nl);
    expect(cutLongCode(join('Try:', '', '    a', '    b', '    c', '    d', '', 'Why?'))).toBe(
      join('Try:', '', CODE_HIDDEN, '', 'Why?')
    );
    const short = join('Try:', '', '    a', '    b', '    c', '', 'Why?');
    expect(cutLongCode(short)).toBe(short);
    const list = join('- one', '    - two', '    - three', '    - four', '    - five');
    expect(cutLongCode(list)).toBe(list);
  });

  it('keeps a loose list continuation, cuts a run at line 0, ignores blank-ish lines', () => {
    const nl = String.fromCharCode(10);
    const join = (...l: string[]) => l.join(nl);
    const loose = join('- Step', '', '    a', '    b', '    c', '    d');
    expect(cutLongCode(loose)).toBe(loose);
    const numbered = join('1. Step', '', '    a', '    b', '    c', '    d');
    expect(cutLongCode(numbered)).toBe(numbered);
    expect(cutLongCode(join('    a', '    b', '    c', '    d', 'x'))).toBe(join(CODE_HIDDEN, 'x'));
    const blankish = join('Try:', '', '    a', '    ', '    b', '    c', '    d');
    expect(cutLongCode(blankish)).toBe(blankish);
  });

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
