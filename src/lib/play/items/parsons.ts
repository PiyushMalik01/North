import type { ParsonsItem } from './types';

const SKILL = 'js-modern';

/** The one required order: 0, 1, 2, ... n-1. */
const inOrder = (n: number) => Array.from({ length: n }, (_, i) => i);

export const PARSONS_ITEMS: ParsonsItem[] = [
  {
    key: 'parsons:sum-array',
    skill: SKILL,
    title: 'Add up an array',
    prompt: 'Build sum(nums), which returns the total of all the numbers.',
    lines: [
      'function sum(nums) {',
      '  let total = 0;',
      '  for (const n of nums) {',
      '    total += n;',
      '  }',
      '  return total;',
      '}',
    ],
    distractor: '    total = n;',
    accepted: [inOrder(7)],
    explanation:
      'The total must start at 0 before the loop. The loop adds each number with +=, and the function returns after the loop ends.',
  },
  {
    key: 'parsons:max-of',
    skill: SKILL,
    title: 'Find the biggest number',
    prompt: 'Build maxOf(nums), which returns the biggest number in a non-empty array.',
    lines: [
      'function maxOf(nums) {',
      '  let max = nums[0];',
      '  for (const n of nums) {',
      '    if (n > max) max = n;',
      '  }',
      '  return max;',
      '}',
    ],
    distractor: '  let max = 0;',
    accepted: [inOrder(7)],
    explanation:
      'Start with the first item, then replace it whenever a bigger one turns up. Starting at 0 would fail for a list of negative numbers.',
  },
  {
    key: 'parsons:reverse-words',
    skill: SKILL,
    title: 'Reverse the words',
    prompt: "Build reverseWords(sentence), so that 'a b c' becomes 'c b a'.",
    lines: [
      'function reverseWords(sentence) {',
      "  const words = sentence.split(' ');",
      '  words.reverse();',
      "  return words.join(' ');",
      '}',
    ],
    distractor: '  words.sort();',
    accepted: [inOrder(5)],
    explanation:
      'Split the sentence into words, reverse that array, then join it back into text. sort() would put the words in alphabetical order instead.',
  },
  {
    key: 'parsons:factorial',
    skill: SKILL,
    title: 'Factorial with a loop',
    prompt: 'Build factorial(n), which multiplies the numbers from 1 up to n.',
    lines: [
      'function factorial(n) {',
      '  let result = 1;',
      '  for (let i = 2; i <= n; i++) {',
      '    result *= i;',
      '  }',
      '  return result;',
      '}',
    ],
    distractor: '  let result = 0;',
    accepted: [inOrder(7)],
    explanation:
      'The product must start at 1. Starting at 0 would make every answer 0, because anything times 0 is 0.',
  },
  {
    key: 'parsons:is-palindrome',
    skill: SKILL,
    title: 'Is it a palindrome',
    prompt: 'Build isPalindrome(text), which ignores upper and lower case.',
    lines: [
      'function isPalindrome(text) {',
      '  const clean = text.toLowerCase();',
      "  const reversed = [...clean].reverse().join('');",
      '  return clean === reversed;',
      '}',
    ],
    distractor: '  return clean === clean.reverse();',
    accepted: [inOrder(5)],
    explanation:
      'Make the lower-case text, then a reversed copy of it, and compare the two. Strings have no reverse method, so the letters go through an array first.',
  },
  {
    key: 'parsons:count-words',
    skill: SKILL,
    title: 'Count each word',
    prompt: 'Build countWords(text), which returns an object with how many times each word appears.',
    lines: [
      'function countWords(text) {',
      '  const counts = {};',
      "  for (const word of text.split(' ')) {",
      '    counts[word] = (counts[word] || 0) + 1;',
      '  }',
      '  return counts;',
      '}',
    ],
    distractor: '    counts[word]++;',
    accepted: [inOrder(7)],
    explanation:
      'The first time a word is seen, counts[word] is undefined, so the || 0 gives it a start. Using ++ on undefined would give NaN.',
  },
  {
    key: 'parsons:unique',
    skill: SKILL,
    title: 'Remove the repeats',
    prompt: 'Build unique(items), which keeps the first copy of each item and drops the later ones.',
    lines: [
      'function unique(items) {',
      '  const seen = new Set();',
      '  return items.filter((item) => {',
      '    const fresh = !seen.has(item);',
      '    seen.add(item);',
      '    return fresh;',
      '  });',
      '}',
    ],
    distractor: '    seen.delete(item);',
    accepted: [inOrder(8)],
    explanation:
      'Check whether the item was seen before, then remember it, then say whether it was new. Doing it in another order would break the answer.',
  },
  {
    key: 'parsons:range',
    skill: SKILL,
    title: 'A list of numbers',
    prompt: 'Build range(start, end), which returns the numbers from start up to but not including end.',
    lines: [
      'function range(start, end) {',
      '  const out = [];',
      '  let i = start;',
      '  while (i < end) out.push(i++);',
      '  return out;',
      '}',
    ],
    distractor: '  let i = end;',
    accepted: [inOrder(6), [0, 2, 1, 3, 4, 5]],
    explanation:
      'The list and the counter must both exist before the loop, in either order. The loop pushes i and then adds one. Starting i at end would give an empty list.',
  },
  {
    key: 'parsons:safe-load',
    skill: SKILL,
    title: 'Load with a fallback',
    prompt: 'Build load(getJson), which returns the items it gets, or an empty array if getting them fails.',
    lines: [
      'async function load(getJson) {',
      '  try {',
      '    const data = await getJson();',
      '    return data.items;',
      '  } catch (error) {',
      '    return [];',
      '  }',
      '}',
    ],
    distractor: '    throw data;',
    accepted: [inOrder(8)],
    explanation:
      'The risky work goes inside try. If it throws, catch returns an empty array instead of letting the error out.',
  },
  {
    key: 'parsons:title-case',
    skill: SKILL,
    title: 'Capitalise every word',
    prompt: "Build titleCase(text), so that 'hello north' becomes 'Hello North'.",
    lines: [
      'function titleCase(text) {',
      '  return text',
      "    .split(' ')",
      '    .map((w) => w[0].toUpperCase() + w.slice(1))',
      "    .join(' ');",
      '}',
    ],
    distractor: '    .reverse()',
    accepted: [inOrder(6)],
    explanation:
      'The chain goes in the order of the work: split into words, change each word, join them back. A step cannot run before the one it needs.',
  },
];
