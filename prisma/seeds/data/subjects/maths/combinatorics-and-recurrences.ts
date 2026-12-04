import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'combinatorics-and-recurrences',
  name: 'Combinatorics and recurrences',
  description:
    'Counting rules, permutations and combinations, the pigeonhole principle, inclusion and exclusion, and solving simple linear recurrences.',
  whyNow:
    'Counting uses sets and functions directly, and recurrences are how counting results are turned into formulas.',
  difficulty: 'intermediate',
  estimatedHours: 8,
  syllabus: [
    'Sum and product rules',
    'Permutations and combinations, with and without repetition, stars and bars, circular arrangements',
    'Binomial theorem and Pascal triangle',
    'Pigeonhole principle and its generalised form',
    'Inclusion and exclusion, including derangements',
    'Linear recurrences: first order and the characteristic equation for second order',
    'Setting up recurrences from counting problems and algorithms',
  ],
  prerequisites: ['sets-relations-and-functions'],
  choice: [
    {
      key: 'maths:combinatorics-and-recurrences:q01',
      kind: 'QUIZ',
      prompt:
        'How many 3-letter strings can be formed from 7 distinct letters if no letter may be repeated?',
      options: [
        '35',
        '343',
        '210',
        '42',
      ],
      answer: 2,
      explanation:
        'Order matters: 7 * 6 * 5 = 210. The 35 is C(7, 3), which ignores order, and 343 allows repeats.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q02',
      kind: 'QUIZ',
      prompt:
        'In how many ways can a committee of 3 be chosen from 8 people?',
      options: [
        '56',
        '336',
        '24',
        '512',
      ],
      answer: 0,
      explanation:
        'Order does not matter: C(8, 3) = (8 * 7 * 6) / 3! = 336 / 6 = 56.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q03',
      kind: 'QUIZ',
      prompt:
        '100 people each have a birth month out of 12 possible months. By the pigeonhole principle, at least how many must share a month?',
      options: [
        '12',
        '7',
        '9',
        '8',
      ],
      answer: 2,
      explanation:
        'ceil(100 / 12) = 9. If every month had at most 8 people there would be at most 96 people.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q04',
      kind: 'QUIZ',
      prompt:
        'How many integers from 1 to 100 are divisible by 2 or by 3?',
      options: [
        '83',
        '67',
        '66',
        '50',
      ],
      answer: 1,
      explanation:
        'By inclusion and exclusion: 50 + 33 - 16 = 67. Adding 50 + 33 without subtracting the 16 multiples of 6 gives 83.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q05',
      kind: 'QUIZ',
      prompt:
        'A sequence has a_n = 5 a_(n-1) - 6 a_(n-2), a_0 = 1 and a_1 = 4. Which formula gives a_n?',
      options: [
        '2 * 3^n - 2^n',
        '3 * 2^n - 2 * 3^n',
        '2^n + 3^n',
        '3^n - 2^n',
      ],
      answer: 0,
      explanation:
        'The roots of r^2 - 5r + 6 = 0 are 2 and 3, so a_n = A * 2^n + B * 3^n. With a_0 = 1 and a_1 = 4 we get A = -1, B = 2. Check: a_2 = 5 * 4 - 6 = 14 = 18 - 4.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q06',
      kind: 'QUIZ',
      prompt:
        'The Tower of Hanoi needs T(n) = 2 T(n - 1) + 1 moves with T(1) = 1. How many moves does it need for 6 disks?',
      options: [
        '64',
        '63',
        '31',
        '127',
      ],
      answer: 1,
      explanation:
        'T(n) = 2^n - 1, so T(6) = 63. The values run 1, 3, 7, 15, 31, 63.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q07',
      kind: 'RAPID_FIRE',
      prompt:
        'How many distinct arrangements are there of the letters of BANANA?',
      options: [
        '720',
        '120',
        '30',
        '60',
      ],
      answer: 3,
      explanation:
        '6 letters with A repeated 3 times and N repeated 2 times gives 6! / (3! * 2!) = 720 / 12 = 60.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q08',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the coefficient of x^2 in the expansion of (1 + x)^5?',
      options: [
        '10',
        '5',
        '20',
        '32',
      ],
      answer: 0,
      explanation:
        'By the binomial theorem it is C(5, 2) = 10.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q09',
      kind: 'RAPID_FIRE',
      prompt:
        'How many bit strings of length 7 have exactly 2 ones?',
      options: [
        '42',
        '14',
        '21',
        '35',
      ],
      answer: 2,
      explanation:
        'Choose which 2 of the 7 positions hold ones: C(7, 2) = 21. The 42 counts ordered choices.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q10',
      kind: 'RAPID_FIRE',
      prompt:
        'What is the least number of integers that must be picked from {1, 2, ..., 10} to be sure that two of them add up to 11?',
      options: [
        '5',
        '6',
        '7',
        '11',
      ],
      answer: 1,
      explanation:
        'The pairs (1,10), (2,9), (3,8), (4,7), (5,6) are 5 boxes, so 6 picks force two from the same pair. Five picks, one per pair, can avoid a sum of 11.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q11',
      kind: 'RAPID_FIRE',
      prompt:
        'How many non-negative integer solutions does x + y + z = 10 have?',
      options: [
        '45',
        '55',
        '220',
        '66',
      ],
      answer: 3,
      explanation:
        'Stars and bars: C(10 + 3 - 1, 3 - 1) = C(12, 2) = 66.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:q12',
      kind: 'RAPID_FIRE',
      prompt:
        'How many derangements (permutations with no fixed point) of 3 objects are there?',
      options: [
        '2',
        '1',
        '3',
        '6',
      ],
      answer: 0,
      explanation:
        'Of the 6 permutations, only the two 3-cycles move every object. By inclusion and exclusion: 6 - 3 * 2 + 3 * 1 - 1 = 2.',
    },
  ],
  reasoning: [
    {
      key: 'maths:combinatorics-and-recurrences:r01',
      prompt:
        'Use inclusion and exclusion to count the integers from 1 to 60 that are divisible by none of 2, 3 and 5. Show each term and explain why the terms alternate in sign.',
      rubric: [
        'Counts single sets: 30, 20 and 12 multiples of 2, 3 and 5',
        'Counts pairwise overlaps 10, 6 and 4 (multiples of 6, 10 and 15) and the triple overlap 2 (multiples of 30)',
        'Computes 60 - 62 + 20 - 2 = 16',
        'Explains that elements in several sets are over-counted by the first sum and the later terms correct it step by step',
      ],
    },
    {
      key: 'maths:combinatorics-and-recurrences:r02',
      prompt:
        'Let a_n be the number of binary strings of length n with no two consecutive 0s. Find a recurrence with initial values, compute a_5, and say which well-known sequence this is.',
      rubric: [
        'Considers the first symbol: a string starting with 1 leaves any valid string of length n - 1',
        'A string starting with 0 must continue with 1, leaving any valid string of length n - 2, so a_n = a_(n-1) + a_(n-2)',
        'Gives a_1 = 2 and a_2 = 3, then a_3 = 5, a_4 = 8, a_5 = 13',
        'Identifies the Fibonacci sequence, shifted by two places',
      ],
    },
  ],
  practice: [
    {
      key: 'maths:combinatorics-and-recurrences:p01',
      kind: 'QUIZ',
      prompt:
        'In how many ways can 6 people be seated around a round table if rotations of a seating count as the same?',
      options: [
        '720',
        '120',
        '24',
        '60',
      ],
      answer: 1,
      explanation:
        'Fix one person to remove rotations and arrange the other 5 freely: 5! = 120.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:p02',
      kind: 'QUIZ',
      prompt:
        'How many integers from 1 to 100 are divisible by 4 or by 6?',
      options: [
        '41',
        '37',
        '33',
        '67',
      ],
      answer: 2,
      explanation:
        'Multiples of 4: 25. Multiples of 6: 16. Both means a multiple of lcm(4, 6) = 12: 8. So 25 + 16 - 8 = 33. The 41 forgets the overlap, the 37 uses 4 * 6 = 24 instead of the lcm, and the 67 counts the integers divisible by neither.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:p03',
      kind: 'QUIZ',
      prompt:
        'A sequence has a_n = 2 a_(n-1) + 3 and a_0 = 1. What is a_4?',
      options: [
        '61',
        '29',
        '125',
        '64',
      ],
      answer: 0,
      explanation:
        'The terms are 1, 5, 13, 29, 61. Closed form: a_n = 2^(n + 2) - 3, so a_4 = 64 - 3 = 61.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:p04',
      kind: 'RAPID_FIRE',
      prompt:
        'Each pair among 10 people shakes hands exactly once. How many handshakes are there?',
      options: [
        '90',
        '100',
        '55',
        '45',
      ],
      answer: 3,
      explanation:
        'C(10, 2) = 10 * 9 / 2 = 45. The 90 counts each handshake twice.',
    },
    {
      key: 'maths:combinatorics-and-recurrences:p05',
      kind: 'RAPID_FIRE',
      prompt:
        'What is C(6, 0) + C(6, 1) + C(6, 2) + C(6, 3) + C(6, 4) + C(6, 5) + C(6, 6)?',
      options: [
        '32',
        '64',
        '36',
        '63',
      ],
      answer: 1,
      explanation:
        'The row of Pascal triangle sums to 2^6 = 64. The 63 forgets the term C(6, 0).',
    },
    {
      key: 'maths:combinatorics-and-recurrences:p06',
      kind: 'RAPID_FIRE',
      prompt:
        'A drawer holds 10 black socks and 10 white socks. How many must be drawn in the dark to be sure of a pair of the same colour?',
      options: [
        '3',
        '2',
        '11',
        '10',
      ],
      answer: 0,
      explanation:
        'With 2 colours, 3 socks put two in the same colour class by the pigeonhole principle; 2 socks can be different.',
    },
  ],
};
