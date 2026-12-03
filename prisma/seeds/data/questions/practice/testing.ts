import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'testing',
  choice: [
    {
      key: 'testing:p01',
      kind: 'QUIZ',
      prompt: 'A test calls `getTotal(cart)` and has no `expect` at all. What does it prove?',
      options: [
        'Only that the function did not throw',
        'That the total is correct',
        'That the cart is not empty',
        'That the function runs in under a second',
      ],
      answer: 0,
      explanation:
        'Without an assertion a test can only fail on an error, so it says nothing about the result.',
    },
    {
      key: 'testing:p02',
      kind: 'QUIZ',
      prompt:
        'A search box waits 500 ms after typing before it searches. How do you test it without really waiting?',
      options: [
        'Add a real sleep of 500 ms in each test',
        'Remove the delay from the code in production',
        'Use fake timers and advance them by 500 ms',
        'Mock the search box to always be empty',
      ],
      answer: 2,
      explanation: 'Fake timers let a test move the clock forward instantly.',
    },
    {
      key: 'testing:p03',
      kind: 'QUIZ',
      prompt:
        'Test B passes alone but fails when it runs after test A, which creates a user that B also uses. What is the problem?',
      options: [
        'Test B is too short to count as a proper test',
        'The tests depend on each other, so each needs its own data',
        'Test A needs a longer and clearer test name',
        'The database is simply too fast for test B to cope',
      ],
      answer: 1,
      explanation:
        'Tests that share leftover state become order dependent, and each test should build what it needs.',
    },
    {
      key: 'testing:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which Vitest function groups related tests together?',
      options: ['`collect`', '`testGroup`', '`bundle`', '`describe`'],
      answer: 3,
      explanation: 'describe wraps a set of tests under one name.',
    },
    {
      key: 'testing:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which Testing Library tool simulates a user typing and clicking most realistically?',
      options: ['`userEvent`', '`fireTime`', '`typeMock`', '`clickAllMock`'],
      answer: 0,
      explanation: 'userEvent mimics the sequence of events a real person triggers.',
    },
    {
      key: 'testing:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What does code coverage tell you?',
      options: [
        'Whether the tests check the right things',
        'Which lines ran while the tests ran',
        'How fast the code runs under load',
        'How many users the app has so far',
      ],
      answer: 1,
      explanation:
        'Coverage reports executed lines, and it cannot tell you whether the checks were good.',
    },
  ],
};
