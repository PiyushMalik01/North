import { describe, expect, it } from 'vitest';
import { ROAST_RULE_IDS, roast } from './roast';

const long = Array.from({ length: 42 }, (_, i) => `  total += ${i};`).join('\n');
const deep = ['if (a) {', 'for (;;) {', 'while (b) {', 'if (c) {', 'if (d) {', 'go();', '}', '}', '}', '}', '}'].join('\n');
const deepOk = deep.replace('if (d) {', 'go();').replace(/\n\}$/, '');

/** [rule, fires, must not fire] */
const CASES: [string, string, string][] = [
  ['var', 'var total = 0;', "const word = 'var total'; // var x\nlet total = 0;"],
  ['loose-equality', 'if (a == b) {}', "if (a === b) {}\nif (a == null) {}\nconst s = 'a == b';"],
  ['nested-ternary', "const s = a ? 'x' : b ? 'y' : 'z';", "const s = a ? 'x' : 'y';\nconst t = a?.b ?? c;\nf(a ? 1 : 2, b ? 3 : 4);"],
  ['long-function', `function f() {\n${long}\n}`, `function f() {\n  return 1;\n}\n// ${long.replace(/\n/g, '\n// ')}`],
  ['deep-nesting', deep, deepOk],
  ['console-log', 'console.log(x);', "// console.log(x)\nconst s = 'console.log(x)';\nconsole.error(x);"],
  ['single-letter-name', 'const d = new Date();', 'for (let i = 0; i < 3; i++) {}\nconst date = new Date();\nconst text = "const d = 1";'],
  ['magic-number', 'const a = x * 1000;\nconst b = y / 1000;', 'const MS = 1000;\nconst a = x * MS;\nconst b = [3, 3, 3];\nconst s = "1000 1000";'],
  ['commented-out-code', '// const total = add(1, 2);', '// this adds the numbers together\n// TODO: add tests;\nconst s = "// const x = 1;";'],
  ['long-line', `const s = ${JSON.stringify('x'.repeat(130))};`.replace(/"x+"/, 'a + ' + 'b + '.repeat(30) + 'c'), 'const s = 1;\n// ' + 'x'.repeat(130)],
];

describe('roast rules', () => {
  it('covers ten rules', () => expect(ROAST_RULE_IDS).toHaveLength(10));

  it.each(CASES)('%s fires on a snippet and not on a clean one', (rule, fires, quiet) => {
    expect(roast(fires).lines.map((l) => l.rule)).toContain(rule);
    expect(roast(quiet).lines.map((l) => l.rule)).not.toContain(rule);
  });

  it('gives the 1-based line, the same lines every time, and never more than five', () => {
    const source = 'const ok = 1;\nvar x = 1;\nconsole.log(x);\nif (x == 2) {}\nconst d = 1;\n// const y = 2;\nconst e = 3000 + 3000;';
    const first = roast(source);
    expect(first).toEqual(roast(source));
    expect(first.lines).toHaveLength(5);
    expect(first.lines.find((l) => l.rule === 'var')?.line).toBe(2);
    expect(first.lines.every((l) => l.roast && l.fix)).toBe(true);
  });

  it('is clean, with a kind note, when nothing fires', () => {
    const r = roast('const total = items.reduce((sum, item) => sum + item.price, 0);\n');
    expect(r).toMatchObject({ lines: [], clean: true });
    expect(r.note).toBeTruthy();
  });

  it('ignores regex literals and template text', () => {
    expect(roast('const pattern = /var x == y/g;\nconst note = `console.log(a ? b : c ? d : e)`;').clean).toBe(true);
  });
});
