import type { WaitForItItem } from './types';

const SKILL = 'js-modern';

/**
 * The typing animation stops at the end of the line that holds the first
 * occurrence of `at`: the deciding part is on screen, what it leads to is not.
 */
const item = (
  key: string,
  pair: string,
  code: string,
  at: string,
  breaks: boolean,
  result: string,
  explanation: string
): WaitForItItem => {
  const eol = code.indexOf('\n', code.indexOf(at) + at.length);
  return {
    key: `wait:${key}`,
    skill: SKILL,
    pair,
    code,
    freezeAt: eol === -1 ? code.length : eol,
    breaks,
    result,
    explanation,
  };
};

export const WAIT_FOR_IT_ITEMS: WaitForItItem[] = [
  item(
    'compare-ok',
    'assign-or-compare',
    "let marks = 40;\nif (marks === 100) {\n  console.log('perfect');\n} else {\n  console.log('keep going');\n}",
    'if (marks ',
    false,
    'keep going',
    'The === compares marks with 100. Marks is 40, so the else branch runs.'
  ),
  item(
    'assign-bug',
    'assign-or-compare',
    "let marks = 40;\nif (marks = 100) {\n  console.log('perfect');\n} else {\n  console.log('keep going');\n}",
    'if (marks ',
    true,
    'perfect',
    'A single = assigns 100 to marks instead of comparing. The value 100 is truthy, so the if always runs, and nothing warns you.'
  ),
  item(
    'const-push',
    'const-reassign',
    'const list = [];\nlist.push(1);\nconsole.log(list.length);',
    'const list = [];\nlist',
    false,
    '1',
    'const stops the name from being reassigned, but the array can still change, so push works.'
  ),
  item(
    'const-assign',
    'const-reassign',
    'const list = [];\nlist = [1];\nconsole.log(list.length);',
    'const list = [];\nlist',
    true,
    'TypeError: Assignment to constant variable.',
    'The second line tries to point the const name at a new array. That is not allowed, so it throws a TypeError.'
  ),
  item(
    'length-ok',
    'property-typo',
    "const names = ['Asha', 'Ravi'];\nconsole.log(names.length);",
    'console.log(names.',
    false,
    '2',
    'The array has two items, so length is 2.'
  ),
  item(
    'length-typo',
    'property-typo',
    "const names = ['Asha', 'Ravi'];\nconsole.log(names.lenght);",
    'console.log(names.',
    true,
    'undefined',
    'lenght is a typo. Reading a property that does not exist gives undefined, not an error, so the mistake stays quiet.'
  ),
  item(
    'json-double',
    'json-quotes',
    'const data = JSON.parse(\'{"n": 5}\');\nconsole.log(data.n);',
    'JSON.parse(',
    false,
    '5',
    'JSON needs double quotes around names. This text is valid JSON, so it parses and n is 5.'
  ),
  item(
    'json-single',
    'json-quotes',
    'const data = JSON.parse("{\'n\': 5}");\nconsole.log(data.n);',
    'JSON.parse(',
    true,
    "SyntaxError: Expected property name or '}' in JSON at position 1",
    'JSON does not allow single quotes, even though JavaScript does. The parser stops at the first one.'
  ),
  item(
    'sort-compare',
    'sort-default',
    'console.log([3, 20, 100].sort((a, b) => a - b).join());',
    '.sort(',
    false,
    '3,20,100',
    'The compare function a - b tells sort to order by number value.'
  ),
  item(
    'sort-plain',
    'sort-default',
    'console.log([3, 20, 100].sort().join());',
    '.sort(',
    true,
    '100,20,3',
    'Without a compare function, sort turns the numbers into text and orders them like words. "100" comes before "20", and "20" before "3".'
  ),
  item(
    'return-same-line',
    'return-newline',
    'function total() {\n  return 1 + 2;\n}\nconsole.log(total());',
    'return',
    false,
    '3',
    'The value is on the same line as return, so the function returns 3.'
  ),
  item(
    'return-next-line',
    'return-newline',
    'function total() {\n  return\n    1 + 2;\n}\nconsole.log(total());',
    'return',
    true,
    'undefined',
    'JavaScript adds a semicolon after a return that ends its line. The function returns nothing, and the sum below it never runs.'
  ),
];
