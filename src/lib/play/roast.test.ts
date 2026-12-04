import { describe, expect, it } from 'vitest';
import { ROAST_RULE_IDS, roast, scanForTest } from './roast';

const long = Array.from({ length: 42 }, (_, i) => `  total += ${i};`).join('\n');
const deep = ['if (a) {', 'for (;;) {', 'while (b) {', 'if (c) {', 'if (d) {', 'go();', '}', '}', '}', '}', '}'].join('\n');
const deepOk = deep.replace('if (d) {', 'go();').replace(/\n\}$/, '');

/** [rule, fires, must not fire] */
const CASES: [string, string, string][] = [
  ['var', 'var total = 0;', "const word = 'var total'; // var x\nlet total = 0;\nif (cfg.var in map) {}\nx.var instanceof Map;\nobj.var = 1;"],
  ['loose-equality', 'if (a == b) {}', "if (a === b) {}\nif (a == null) {}\nif (null == a) {}\nif (a != null) {}\nconst text = 'a == b';"],
  ['nested-ternary', "const s = a ? 'x' : b ? 'y' : 'z';", "const s = a ? 'x' : 'y';\nconst t = a?.b ?? c;\nf(a ? 1 : 2, b ? 3 : 4);\nconst g = (x?: number) => (x ? 1 : 2);\nconst h = (a ? 'x' : 'y') + (b ? 'p' : 'q');"],
  ['long-function', `function f() {\n${long}\n}`, `function f() {\n  return 1;\n}\n// ${long.replace(/\n/g, '\n// ')}`],
  ['deep-nesting', deep, deepOk],
  ['console-log', 'console.log(total);\nreturn total;', "// console.log(x)\nconst text = 'console.log(x)';\nconsole.error(x);\nreturn 1;"],
  ['single-letter-name', 'const d = new Date();', 'for (let i = 0; i < 3; i++) {}\nconst date = new Date();\nconst text = "const d = 1";\nconst $ = 1;\nconst _ = 2;'],
  ['magic-number', 'const a = x * 1000;\nconst b = y / 1000;', 'const MS = 1000;\nconst a = x * MS;\nconst b = [3, 3, 3];\nconst text = "1000 1000";\nres.status(404).end();\nres.status(404).end();\nf(500); f(500); g(429); g(429);'],
  ['commented-out-code', '// const total = add(1, 2);', '// this adds the numbers together\n// TODO: add tests;\nconst s = "// const x = 1;";'],
  ['long-line', `const s = ${JSON.stringify('x'.repeat(130))};`.replace(/"x+"/, 'a + ' + 'b + '.repeat(30) + 'c'), 'const s = 1;\n// ' + 'x'.repeat(130) + '\nconst url = "' + 'x'.repeat(130) + '";'],
];

describe('roast rules', () => {
  it('covers ten rules', () => expect(ROAST_RULE_IDS).toHaveLength(10));

  it.each(CASES)('%s fires on a snippet and not on a clean one', (rule, fires, quiet) => {
    expect(roast(fires).lines.map((l) => l.rule)).toContain(rule);
    expect(roast(quiet).lines.map((l) => l.rule)).not.toContain(rule);
  });

  it('does not roast the console.log of a program that only prints its answer', () => {
    expect(roast('const count = Number(input);\nconsole.log(solve(count));').clean).toBe(true);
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

  it('keeps code and raw the same size and never throws on nasty input', () => {
    const nasty = [
      "const a = 'unterminated\nvar x = 1;\nconst b = \"also",
      'const a = "x',
      'x = `${`',
      'x = `${a ? `b` : `c${d}`}`; var z = 1;',
      '/* open',
      "/[/\nvar y",
      "'\\",
      'a / b / c; var q',
      '\r\n\r\nvar r\r\n',
      '',
    ];
    for (const src of nasty) {
      expect(() => roast(src), src).not.toThrow();
      const scanned = scanForTest(src);
      const raw = src.replace(/\r\n?/g, '\n').split('\n');
      expect(scanned.code.length).toBe(raw.length);
      scanned.code.forEach((l, i) => expect(l.length).toBe(raw[i].length));
    }
  });

  it('keeps line numbers after an unterminated string', () => {
    expect(roast("const word = 'oops\nvar total = 1;").lines[0]).toMatchObject({ rule: 'var', line: 2 });
    expect(roast("const word = 'oops\n" + 'x'.repeat(130)).lines.map((l) => l.line)).toEqual([2]);
  });

  it('reads a slash after ++, a name or a number as division', () => {
    expect(roast('i++ / 2; var total = 1').lines.map((l) => l.rule)).toContain('var');
    expect(roast('a / b / c;\nvar total = 1;').lines[0]).toMatchObject({ rule: 'var', line: 2 });
    expect(roast('const n = 10 / 2 / 5; var total = 1;').lines.map((l) => l.rule)).toContain('var');
  });

  it('blanks a nested template as one span', () => {
    expect(roast("const note = `${c ? `x` : ''}`;").clean).toBe(true);
    expect(roast('const note = `a ${`var total ${b}`} var total`;\nvar total = 1;').lines[0]).toMatchObject({ rule: 'var', line: 2 });
  });

  it('stays fast on a 20,000 character worst case', () => {
    const slashes = '/?'.repeat(300);
    const source = ' '.repeat(19_000) + slashes + '\n' + 'a ? '.repeat(100) + '/'.repeat(300);
    const start = performance.now();
    roast(source);
    roast('var x = ' + 'function(){'.repeat(1500));
    expect(performance.now() - start).toBeLessThan(200);
  });
});
