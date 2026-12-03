import type { BigOItem } from './types';

const SKILL = 'js-modern';
const N = 8;

/** Indexes 0..N-1, one at a time. */
const each = (): number[][] => Array.from({ length: N }, (_, i) => [i]);

/** Every pair [i, j] for the two nested loops, with j starting at `from(i)`. */
const nested = (from: (i: number) => number, to: (i: number) => number = () => N): number[][] =>
  Array.from({ length: N }, (_, i) => i).flatMap((i) =>
    Array.from({ length: Math.max(0, to(i) - from(i)) }, (_, k) => [i, from(i) + k])
  );

/** [i, j] with j doubling: 1, 2, 4. */
const doubling = (): number[][] =>
  Array.from({ length: N }, (_, i) => i).flatMap((i) => [1, 2, 4].map((j) => [i, j]));

/** Passes with step 1, 2, 4: each touches [i, i + step]. */
const passes = (): number[][] =>
  [1, 2, 4].flatMap((step) => Array.from({ length: N - step }, (_, i) => [i, i + step]));

/** Meets in the middle: [0, 7], [1, 6], [2, 5], [3, 4]. */
const twoPointers = (): number[][] => Array.from({ length: N / 2 }, (_, i) => [i, N - 1 - i]);

/** Bubble pass: [j, j + 1] for j up to N - 2 - i, for each i. */
const adjacent = (): number[][] =>
  Array.from({ length: N - 1 }, (_, i) => i).flatMap((i) =>
    Array.from({ length: N - 1 - i }, (_, j) => [j, j + 1])
  );

export const BIG_O_ITEMS: BigOItem[] = [
  {
    key: 'bigo:sum',
    skill: SKILL,
    title: 'Add them up',
    code:
      'function sum(arr) {\n  let total = 0;\n  for (let i = 0; i < arr.length; i++) {\n    total += arr[i];\n  }\n  return total;\n}',
    answer: 'O(n)',
    trace: each(),
    explanation: 'One loop that visits each item once. Double the items and the work doubles.',
  },
  {
    key: 'bigo:all-pairs',
    skill: SKILL,
    title: 'Every item with every item',
    code:
      'function allPairs(arr) {\n  let total = 0;\n  for (let i = 0; i < arr.length; i++) {\n    for (let j = 0; j < arr.length; j++) {\n      total += arr[i] * arr[j];\n    }\n  }\n  return total;\n}',
    answer: 'O(n^2)',
    trace: nested(() => 0),
    explanation:
      'A loop inside a loop, and both go over the whole array. Double the items and the work grows four times.',
  },
  {
    key: 'bigo:doubling-inner',
    skill: SKILL,
    title: 'An inner loop that doubles',
    code:
      'function spread(arr) {\n  let total = 0;\n  for (let i = 0; i < arr.length; i++) {\n    for (let j = 1; j < arr.length; j *= 2) {\n      total += arr[i] * arr[j];\n    }\n  }\n  return total;\n}',
    answer: 'O(n log n)',
    trace: doubling(),
    explanation:
      'The outer loop runs n times. The inner j doubles each turn, so it takes only about log n steps. Together that is n log n.',
  },
  {
    key: 'bigo:two-pointers',
    skill: SKILL,
    title: 'Closing in from both ends',
    code:
      'function pairUp(arr) {\n  let total = 0;\n  let lo = 0;\n  let hi = arr.length - 1;\n  while (lo < hi) {\n    total += arr[lo] * arr[hi];\n    lo++;\n    hi--;\n  }\n  return total;\n}',
    answer: 'O(n)',
    trace: twoPointers(),
    explanation:
      'The two ends move towards each other and meet in the middle. Each item is visited once, so the work grows in step with n.',
  },
  {
    key: 'bigo:has-duplicate',
    skill: SKILL,
    title: 'Look for a duplicate',
    code:
      'function hasDuplicate(arr) {\n  for (let i = 0; i < arr.length; i++) {\n    for (let j = i + 1; j < arr.length; j++) {\n      if (arr[i] === arr[j]) return true;\n    }\n  }\n  return false;\n}',
    answer: 'O(n^2)',
    trace: nested((i) => i + 1),
    explanation:
      'In the worst case, when there is no duplicate, each item is compared with all the items after it. That is about half of n times n, and constants do not count, so it is still n squared.',
  },
  {
    key: 'bigo:doubling-passes',
    skill: SKILL,
    title: 'Passes that double their step',
    code:
      'function mergePasses(arr) {\n  let total = 0;\n  for (let step = 1; step < arr.length; step *= 2) {\n    for (let i = 0; i + step < arr.length; i++) {\n      total += arr[i] * arr[i + step];\n    }\n  }\n  return total;\n}',
    answer: 'O(n log n)',
    trace: passes(),
    explanation:
      'The step doubles every pass, so there are about log n passes. Each pass goes over about n items, so the total is n log n.',
  },
  {
    key: 'bigo:max',
    skill: SKILL,
    title: 'Find the biggest',
    code:
      'function biggest(arr) {\n  let best = -Infinity;\n  for (const x of arr) {\n    if (x > best) best = x;\n  }\n  return best;\n}',
    answer: 'O(n)',
    trace: each(),
    explanation: 'The loop looks at each item once and keeps the biggest. The work grows in step with n.',
  },
  {
    key: 'bigo:bubble-count',
    skill: SKILL,
    title: 'Count the pairs out of order',
    code:
      'function countOutOfOrder(arr) {\n  let count = 0;\n  for (let i = 0; i < arr.length - 1; i++) {\n    for (let j = 0; j < arr.length - 1 - i; j++) {\n      if (arr[j] > arr[j + 1]) count++;\n    }\n  }\n  return count;\n}',
    answer: 'O(n^2)',
    trace: adjacent(),
    explanation:
      'Each pass compares neighbours, and there are about n passes. The passes get shorter, but the total is still about n times n over two, which is n squared.',
  },
];
