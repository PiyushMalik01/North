import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'testing',
  choice: [
    {
      key: 'testing:q01',
      kind: 'QUIZ',
      prompt:
        'A component renders `<button>Save</button>`. Which Testing Library query follows its guiding principles best?',
      options: [
        "`screen.getByRole('button', { name: 'Save' })`",
        "`screen.getByTestId('save-button')`",
        "`container.querySelector('button.btn-primary')`",
        "`screen.getByText('Save').parentElement`",
      ],
      answer: 0,
      explanation:
        'Querying by role and accessible name mirrors how users and assistive tech find the button, so the test survives markup and class changes.',
    },
    {
      key: 'testing:q02',
      kind: 'QUIZ',
      prompt:
        "A `Profile` component fetches a user and shows their name after the request resolves. This test fails: `render(<Profile />); expect(screen.getByText('Ada')).toBeInTheDocument();`. What is the right fix?",
      options: [
        'Wrap the call in `try/catch` so the failure is ignored',
        "Use `await screen.findByText('Ada')` to wait for it",
        'Replace the assertion with `expect(true).toBe(true)`',
        'Call `render` twice so the data has time to arrive',
      ],
      answer: 1,
      explanation:
        'The text appears asynchronously, and `findBy*` queries retry until the element shows up or a timeout passes.',
    },
    {
      key: 'testing:q03',
      kind: 'QUIZ',
      prompt:
        'You want component tests that keep passing when the code switches from `fetch` to `axios`. Which mocking approach fits?',
      options: [
        'Mock the `fetch` global with `vi.fn()` in every test file',
        'Spy on the component hook and return hard-coded results',
        'Use MSW to intercept requests at the network level',
        'Replace the component with a stub that skips the request',
      ],
      answer: 2,
      explanation:
        'MSW intercepts at the network boundary, so the test does not care which HTTP client the component uses.',
    },
    {
      key: 'testing:q04',
      kind: 'QUIZ',
      prompt:
        'Checkout has a price calculation function with about 30 edge cases (discounts, tax, rounding). Where should most of those cases be tested?',
      options: [
        'Thirty separate Playwright flows through the checkout page',
        'Thirty visual regression snapshots of the order summary',
        'Component tests that click through the cart UI for every case',
        'Unit tests on the function, plus one E2E for the happy path',
      ],
      answer: 3,
      explanation:
        'Pure logic with many cases belongs in fast unit tests, while a single E2E confirms the pieces are wired together.',
    },
    {
      key: 'testing:q05',
      kind: 'QUIZ',
      prompt:
        "This Playwright test is flaky: `await page.click('text=Save'); await page.waitForTimeout(2000); expect(await page.isVisible('text=Saved')).toBe(true);`. What is the best fix?",
      options: [
        'Raise it to `waitForTimeout(10000)` so it is rarely too short',
        "Use `await expect(page.getByText('Saved')).toBeVisible()`",
        'Run it with `--retries=3` and accept it if any run passes',
        'Remove the assertion since the `click` already worked',
      ],
      answer: 1,
      explanation:
        'Web-first assertions retry until the condition holds, so they are neither slower than needed nor too short.',
    },
    {
      key: 'testing:q06',
      kind: 'QUIZ',
      prompt:
        'You deliberately changed the site font, and a Playwright visual regression test now fails on three screenshots. What should you do?',
      options: [
        'Delete the visual tests because they block your change',
        'Loosen the pixel threshold until the failures go away',
        'Review the diffs, then update and commit the baselines',
        'Revert the font change so the old images still match',
      ],
      answer: 2,
      explanation:
        'When the diff shows only the intended change, you accept it by regenerating the baseline snapshots and committing them.',
    },
    {
      key: 'testing:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Which tool drives a real browser for end-to-end tests?',
      options: ['Vitest', 'Testing Library', 'MSW', 'Playwright'],
      answer: 3,
      explanation: 'Playwright automates real browsers such as Chromium, Firefox and WebKit.',
    },
    {
      key: 'testing:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Complete the Testing Library principle: tests should resemble how...',
      options: [
        'users actually use the software',
        'developers read the source code',
        'the framework renders internally',
        'the bundler splits the modules',
      ],
      answer: 0,
      explanation:
        'The more your tests resemble real usage, the more confidence they give you that the app works.',
    },
    {
      key: 'testing:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which Vitest helper creates a mock function?',
      options: ['`test.mock()`', '`expect.fn()`', '`vi.fn()`', '`describe.fn()`'],
      answer: 2,
      explanation:
        '`vi.fn()` returns a mock function that records calls and can fake return values.',
    },
    {
      key: 'testing:q10',
      kind: 'RAPID_FIRE',
      prompt: 'In the test pyramid, which kind of test should be the most numerous?',
      options: ['End-to-end tests', 'Unit tests', 'Manual tests', 'Visual tests'],
      answer: 1,
      explanation: 'Unit tests are fast and cheap, so you can afford many of them at the base.',
    },
    {
      key: 'testing:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which query is correct for asserting that an element is NOT in the document?',
      options: [
        '`queryByText`, which returns null',
        '`getByText`, which returns null',
        '`findByText`, which returns null',
        '`getAllByText`, which returns null',
      ],
      answer: 0,
      explanation: '`queryBy*` returns null when nothing matches, while `getBy*` throws.',
    },
    {
      key: 'testing:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Before clicking an element, Playwright automatically waits until it is...',
      options: ['minified', 'cached', 'pre-rendered', 'actionable'],
      answer: 3,
      explanation:
        'Auto-waiting checks that the element is visible, stable and enabled before acting.',
    },
  ],
  reasoning: [
    {
      key: 'testing:r01',
      prompt:
        'A teammate wrote component tests that read internal state and call private methods. Every refactor breaks them, even when the UI works fine. Explain what is wrong with this approach, what you would test instead, and how you would rewrite one test.',
      rubric: [
        'Identifies that the tests are coupled to implementation details rather than user-visible behavior.',
        'Explains the cost: false failures on refactors and low confidence that the real UI works.',
        'Proposes rendering the component and interacting like a user (roles, labels, clicks, typing).',
        'Asserts on what the user sees or what outgoing requests are made, not internal state.',
        'Gives a concrete rewrite, for example a role query plus a user event and an assertion on visible output.',
      ],
    },
    {
      key: 'testing:r02',
      prompt:
        'You have two days to add tests to a small SaaS app with sign-up, a form with validation, and a custom hook. Decide what you would test at the unit, component and end-to-end levels, and explain why you would not simply cover everything with Playwright.',
      rubric: [
        'Assigns the hook and pure logic to fast unit tests.',
        'Assigns the form validation and error messages to component tests.',
        'Reserves Playwright for one or two critical journeys such as sign-up followed by a first action.',
        'Explains that E2E tests are slow, costlier to maintain and harder to debug, so they stay few.',
        'Mentions running the suites in CI so regressions are caught before merge.',
      ],
    },
  ],
};
