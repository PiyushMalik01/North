import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'js-modern',
  choice: [
    {
      key: 'js-modern:p01',
      kind: 'QUIZ',
      prompt: 'What is `rest` after `const { a, ...rest } = { a: 1, b: 2, c: 3 };`?',
      options: ['`{ a: 1, b: 2, c: 3 }`', '`[2, 3]`', '`{ a: 1 }`', '`{ b: 2, c: 3 }`'],
      answer: 3,
      explanation:
        'The rest element collects every property that was not picked out by name into a new object.',
    },
    {
      key: 'js-modern:p02',
      kind: 'QUIZ',
      prompt:
        'You cache data keyed by DOM nodes and want an entry to disappear once its node is removed and garbage collected. What fits best?',
      options: [
        'A `Map`, which drops keys that are no longer used',
        'A `WeakMap`, which does not keep its keys alive',
        'A `Set`, which stores each node only once',
        'A plain object, which keeps keys as strings',
      ],
      answer: 1,
      explanation:
        'A WeakMap holds its keys weakly, so a key with no other references can be collected together with its entry.',
    },
    {
      key: 'js-modern:p03',
      kind: 'QUIZ',
      prompt:
        'A module has `export const x = 1;` and `export default function f() {}`. Which line imports both?',
      options: [
        '`import f, { x } from "./m.js"`',
        '`import { f, x } from "./m.js"`',
        '`import { default, x } from "./m.js"`',
        '`import * f, x from "./m.js"`',
      ],
      answer: 0,
      explanation:
        'The default export is imported by a bare name, and named exports go inside braces.',
    },
    {
      key: 'js-modern:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which method turns a JSON string into a JavaScript value?',
      options: ['`JSON.stringify`', '`JSON.decode`', '`JSON.parse`', '`JSON.read`'],
      answer: 2,
      explanation: 'JSON.parse reads text and builds the value, while stringify does the opposite.',
    },
    {
      key: 'js-modern:p05',
      kind: 'RAPID_FIRE',
      prompt: 'What is `[...new Set([1, 1, 2])]`?',
      options: ['`[1, 1, 2]`', '`[2]`', '`{ 1, 2 }`', '`[1, 2]`'],
      answer: 3,
      explanation: 'A Set keeps each value once, and spreading it gives back an array.',
    },
    {
      key: 'js-modern:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What does `user?.name` give when `user` is `undefined`?',
      options: ['`undefined`', 'It throws a TypeError', '`null`', 'An empty string'],
      answer: 0,
      explanation:
        'Optional chaining stops at a missing value and returns undefined instead of throwing.',
    },
  ],
};
