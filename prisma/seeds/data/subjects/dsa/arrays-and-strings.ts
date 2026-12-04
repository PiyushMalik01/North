import type { SubjectTopic } from '../types';

export const topic: SubjectTopic = {
  slug: 'arrays-and-strings',
  name: 'Arrays and strings',
  description:
    'Contiguous storage, index arithmetic, dynamic arrays and the standard array techniques: two pointers, sliding window and prefix sums.',
  whyNow:
    'Every other structure in this subject is measured against the array, and most exam problems reduce to one of its few techniques.',
  difficulty: 'beginner',
  estimatedHours: 6,
  syllabus: [
    'Memory layout, index arithmetic and row-major order for 2D arrays',
    'Cost of access, search, insert and delete in a static array',
    'Dynamic arrays and amortised analysis of doubling',
    'Binary search on a sorted array',
    'Two pointers and sliding window techniques',
    'Prefix sums and the maximum subarray problem',
    'Strings: immutability, concatenation cost and in-place reversal',
  ],
  prerequisites: [],
  choice: [
    {
      key: 'dsa:arrays-and-strings:q01',
      kind: 'QUIZ',
      prompt:
        'A dynamic array holds n elements in order. What is the worst-case time to insert a new element at index 0?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      answer: 2,
      explanation:
        'Every existing element must shift one place right to open index 0, which is n moves.',
    },
    {
      key: 'dsa:arrays-and-strings:q02',
      kind: 'QUIZ',
      prompt:
        'Binary search runs on a sorted array of 1000 elements. At most how many elements does it examine before it answers?',
      options: ['32', '10', '500', '1000'],
      answer: 1,
      explanation:
        'Each step halves the range, so the worst case is floor(log2 1000) + 1 = 10, because 2^10 = 1024 covers 1000 elements.',
    },
    {
      key: 'dsa:arrays-and-strings:q03',
      kind: 'QUIZ',
      prompt:
        'A dynamic array doubles its capacity whenever it is full. What is the amortised cost of one append over a long run of n appends?',
      options: ['O(n)', 'O(log n)', 'O(n log n)', 'O(1)'],
      answer: 3,
      explanation:
        'The copies at each doubling sum to less than 2n over n appends, so the average cost per append is constant.',
    },
    {
      key: 'dsa:arrays-and-strings:q04',
      kind: 'QUIZ',
      prompt:
        'A sorted array of n integers is given with a target sum. Which method decides whether two elements add up to the target in O(n) time and O(1) extra space?',
      options: [
        'Keep one index at each end and move inward, comparing the pair sum with the target',
        'Insert every element into a hash set and look up target minus each element',
        'Run a binary search for the complement of each element in turn',
        'Copy the array, sort the copy and compare neighbouring elements pairwise',
      ],
      answer: 0,
      explanation:
        'A too-small sum moves the left index right and a too-large sum moves the right index left, so each element is visited once with no extra storage.',
    },
    {
      key: 'dsa:arrays-and-strings:q05',
      kind: 'QUIZ',
      prompt:
        'An int a[R][C] is stored in row-major order from base address B, and each element takes s bytes. What is the address of `a[i][j]`?',
      options: [
        '`B + (i * R + j) * s`',
        '`B + (j * C + i) * s`',
        '`B + (i * C + j) * s`',
        '`B + (i + j) * s`',
      ],
      answer: 2,
      explanation:
        'Row-major order places i complete rows of C elements before row i, then j more elements into that row.',
    },
    {
      key: 'dsa:arrays-and-strings:q06',
      kind: 'QUIZ',
      prompt:
        'Strings are immutable. A loop builds a string of n characters with `s = s + c`, one character per iteration. What is the total running time?',
      options: ['O(n)', 'O(n^2)', 'O(n log n)', 'O(log n)'],
      answer: 1,
      explanation:
        'Each concatenation copies the whole current string, so the copies cost 1 + 2 + ... + n, which is about n^2 / 2.',
    },
    {
      key: 'dsa:arrays-and-strings:q07',
      kind: 'RAPID_FIRE',
      prompt: 'What is the time to read a[i] from an array when the index i is known?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(i)'],
      answer: 0,
      explanation: 'The address is computed from the base and the index, so there is no search.',
    },
    {
      key: 'dsa:arrays-and-strings:q08',
      kind: 'RAPID_FIRE',
      prompt: 'What is the worst-case time of linear search in an unsorted array of n elements?',
      options: ['O(1)', 'O(log n)', 'O(n log n)', 'O(n)'],
      answer: 3,
      explanation: 'The key may be last or absent, so all n elements are examined.',
    },
    {
      key: 'dsa:arrays-and-strings:q09',
      kind: 'RAPID_FIRE',
      prompt: 'What must hold for binary search to work on an array?',
      options: [
        'It has no duplicate values',
        'It is sorted',
        'Its length is a power of two',
        'It holds only integers',
      ],
      answer: 1,
      explanation: 'Discarding half the range is only valid when the order tells which half cannot hold the key.',
    },
    {
      key: 'dsa:arrays-and-strings:q10',
      kind: 'RAPID_FIRE',
      prompt: 'How long does it take to reverse an array of n characters in place by swapping from both ends?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
      answer: 2,
      explanation: 'There are n / 2 swaps, each constant time.',
    },
    {
      key: 'dsa:arrays-and-strings:q11',
      kind: 'RAPID_FIRE',
      prompt: 'How many non-empty contiguous subarrays does an array of n elements have?',
      options: ['n(n + 1) / 2', 'n(n - 1) / 2', 'n^2 / 2 + n', '2^n - 1'],
      answer: 0,
      explanation: 'There are n subarrays of length 1, n - 1 of length 2, and so on, which sums to n(n + 1) / 2.',
    },
    {
      key: 'dsa:arrays-and-strings:q12',
      kind: 'RAPID_FIRE',
      prompt: 'A window of fixed size k slides one step along an array. How is its running sum updated?',
      options: [
        'Re-add all k elements of the window',
        'Sort the window and take its sum',
        'Binary search for the window midpoint',
        'Add the new element and subtract the old one',
      ],
      answer: 3,
      explanation: 'Only one element enters and one leaves, so each step costs O(1) instead of O(k).',
    },
  ],
  reasoning: [
    {
      key: 'dsa:arrays-and-strings:r01',
      prompt:
        'A dynamic array doubles its capacity when full. Explain why appending is O(1) amortised although a single append can cost O(n), and what happens to the total cost if it grows by a fixed 10 slots instead.',
      rubric: [
        'States that a full array triggers an O(n) copy into a larger block, so one append can cost O(n)',
        'Shows that the copies at sizes 1, 2, 4, ... sum to less than 2n, so n appends cost O(n) in total',
        'Concludes the average cost per append is constant (amortised O(1))',
        'Shows that growing by a fixed step copies about n / 10 times, so the total is O(n^2) and the amortised cost is O(n)',
      ],
    },
    {
      key: 'dsa:arrays-and-strings:r02',
      prompt:
        'Describe how to find whether two elements of a sorted array sum to a target using two pointers. Explain why it is correct, state its time and space cost, and compare it with the brute force approach.',
      rubric: [
        'Places one pointer at each end and compares the pair sum with the target',
        'Moves the left pointer right when the sum is too small and the right pointer left when it is too large',
        'Explains correctness: the discarded element cannot be part of any valid pair, because the array is sorted',
        'States O(n) time and O(1) extra space against O(n^2) for checking every pair',
      ],
    },
  ],
  practice: [
    {
      key: 'dsa:arrays-and-strings:p01',
      kind: 'QUIZ',
      prompt:
        'An array holds n elements at indices 0 to n - 1. To insert a new element at index k and keep the order, how many existing elements must shift?',
      options: ['k', 'n - k', 'n', 'n - k - 1'],
      answer: 1,
      explanation: 'The elements at indices k through n - 1 each move one place right, which is n - k elements.',
    },
    {
      key: 'dsa:arrays-and-strings:p02',
      kind: 'QUIZ',
      prompt:
        'A string of n characters is checked for being a palindrome by comparing characters from both ends. What is the largest number of comparisons needed?',
      options: ['n - 1 at most', 'n at most', 'ceil(n / 2)', 'floor(n / 2)'],
      answer: 3,
      explanation:
        'Each comparison pairs two characters, and for odd n the middle one needs no partner, so there are floor(n / 2) comparisons.',
    },
    {
      key: 'dsa:arrays-and-strings:p03',
      kind: 'QUIZ',
      prompt:
        'What is the maximum sum of a non-empty contiguous subarray of [-2, 1, -3, 4, -1, 2, 1, -5, 4]?',
      options: ['6', '7', '5', '4'],
      answer: 0,
      explanation: 'The subarray [4, -1, 2, 1] sums to 6, and no extension or other run does better.',
    },
    {
      key: 'dsa:arrays-and-strings:p04',
      kind: 'RAPID_FIRE',
      prompt: 'In a C-like language, what does the name of an array usually mean in an expression?',
      options: [
        'A copy of the whole array',
        'The number of elements',
        'A pointer to its first element',
        'The value of its last element',
      ],
      answer: 2,
      explanation: 'The array name decays to the address of element 0, which is why indexing is pointer arithmetic.',
    },
    {
      key: 'dsa:arrays-and-strings:p05',
      kind: 'RAPID_FIRE',
      prompt: 'How many bytes does the C string "hello" occupy, counting the terminator, with 1-byte characters?',
      options: ['4', '5', '7', '6'],
      answer: 3,
      explanation: 'Five characters plus the terminating null byte make six.',
    },
    {
      key: 'dsa:arrays-and-strings:p06',
      kind: 'RAPID_FIRE',
      prompt: 'An array of n elements is rotated by k places in place using three reversals. What is the time cost?',
      options: ['O(n)', 'O(k)', 'O(n * k)', 'O(n log n)'],
      answer: 0,
      explanation: 'Reversing the whole array and then the two parts touches each element a constant number of times.',
    },
  ],
};
