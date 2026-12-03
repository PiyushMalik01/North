/**
 * SERVER-ONLY test bank for coding challenges.
 *
 * Never import this from a client component: it contains hidden test cases and
 * their expected outputs, which must not reach the browser. Client code should use
 * the sanitised view from ./index (listChallengesPublic / getChallengePublic).
 */
import type { CodingChallenge } from './types';

export const CHALLENGES: CodingChallenge[] = [
  {
    id: 'sum-array',
    title: 'Sum an array',
    prompt:
      'Implement sumArray(nums): return the sum of an array of numbers. An empty ' +
      'array sums to 0. Use Array.reduce; no for-loops.',
    entry: 'sumArray',
    skill: 'js-modern',
    starter: 'function sumArray(nums) {\n  // return the total of nums\n  \n}\n',
    xp: 120,
    timeoutMs: 2000,
    tests: [
      { name: 'basic', args: [[1, 2, 3, 4]], expected: 10, sample: true },
      { name: 'empty', args: [[]], expected: 0, sample: true },
      { name: 'negatives', args: [[10, -3, 7]], expected: 14 },
      { name: 'single', args: [[42]], expected: 42 },
      { name: 'floats', args: [[0.5, 0.25, 0.25]], expected: 1 },
    ],
  },
  {
    id: 'reverse-string',
    title: 'Reverse a string',
    prompt: 'Implement reverseString(s): return the string s reversed.',
    entry: 'reverseString',
    skill: 'js-modern',
    starter: 'function reverseString(s) {\n  \n}\n',
    xp: 100,
    timeoutMs: 2000,
    tests: [
      { name: 'word', args: ['hello'], expected: 'olleh', sample: true },
      { name: 'empty', args: [''], expected: '', sample: true },
      { name: 'single', args: ['a'], expected: 'a' },
      { name: 'palindrome', args: ['racecar'], expected: 'racecar' },
      { name: 'spaces', args: ['a b c'], expected: 'c b a' },
    ],
  },
  {
    id: 'count-vowels',
    title: 'Count the vowels',
    prompt:
      'Implement countVowels(s): return how many vowels (a, e, i, o, u, ' +
      'case-insensitive) are in the string s.',
    entry: 'countVowels',
    skill: 'js-modern',
    starter: 'function countVowels(s) {\n  \n}\n',
    xp: 110,
    timeoutMs: 2000,
    tests: [
      { name: 'basic', args: ['hello'], expected: 2, sample: true },
      { name: 'none', args: ['xyz'], expected: 0, sample: true },
      { name: 'uppercase', args: ['AEIOU'], expected: 5 },
      { name: 'mixed', args: ['North Star'], expected: 2 },
      { name: 'empty', args: [''], expected: 0 },
    ],
  },
];

export function findChallenge(id: string): CodingChallenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}
