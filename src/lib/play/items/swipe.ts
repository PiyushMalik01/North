import type { SwipeSortLine } from './types';

const line = (n: number, code: string, valid: boolean, why: string): SwipeSortLine => ({
  key: `swipe:${String(n).padStart(2, '0')}`,
  code,
  valid,
  why,
});

/** Each line is judged alone, as a whole script. Valid and invalid alternate. */
export const SWIPE_LINES: SwipeSortLine[] = [
  line(1, 'const price = 499;', true, 'A normal declaration with a value.'),
  line(2, 'const a;', false, 'A const must be given a value when it is declared.'),
  line(3, 'let $total = 0, _count = 1;', true, 'Names may start with $ or _, and one let can declare two names.'),
  line(4, 'let 2nd = 5;', false, 'A name cannot start with a digit.'),
  line(5, 'const double = (n) => n * 2;', true, 'A valid arrow function.'),
  line(6, 'let a = 1; let a = 2;', false, 'The same name cannot be declared twice with let.'),
  line(7, 'const { a, b } = { a: 1, b: 2 };', true, 'Destructuring from an object is allowed.'),
  line(8, 'const class = 1;', false, 'class is a reserved word, so it cannot be a name.'),
  line(9, 'const o = { class: 1, if: 2 };', true, 'Reserved words are allowed as property names.'),
  line(10, 'function (a) {}', false, 'A function declaration needs a name.'),
  line(11, 'var a = 1, a = 2;', true, 'var allows the same name to be declared again.'),
  line(12, 'if (x = 1 {}', false, 'The closing parenthesis of the condition is missing.'),
  line(13, 'const big = 1_000_000;', true, 'Underscores are allowed between digits.'),
  line(14, 'const pair = [1, 2;', false, 'The array is never closed with ].'),
  line(15, 'let [first, ...others] = [1, 2, 3];', true, 'Array destructuring with a rest name is allowed.'),
  line(16, 'let x = ;', false, 'A value is missing after the equals sign.'),
  line(17, 'for (let i = 0; i < 3; i++) {}', true, 'A complete loop with an empty body.'),
  line(18, 'let let = 1;', false, 'let cannot be used as the name of a let variable.'),
  line(19, 'const msg = `hi ${1 + 1}`;', true, 'A template literal with an expression inside.'),
  line(20, 'const o = { a: 1 b: 2 };', false, 'A comma is missing between the two properties.'),
  line(21, 'async function load() { await 1; }', true, 'await is allowed inside an async function.'),
  line(22, 'x ==== y;', false, '==== is not an operator. Use === to compare.'),
  line(23, 'label: for (;;) { break label; }', true, 'A label with break is valid.'),
  line(24, 'break;', false, 'break is only allowed inside a loop or a switch.'),
];
