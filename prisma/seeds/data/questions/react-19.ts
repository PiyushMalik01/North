import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'react-19',
  choice: [
    {
      key: 'react-19:q01',
      kind: 'QUIZ',
      prompt:
        'Typing in a search box feels laggy because each keystroke also re-renders a huge filtered list. Which hook lets you mark the list update as non-urgent so typing stays responsive?',
      options: ['`useLayoutEffect`', '`useTransition`', '`useId`', '`useSyncExternalStore`'],
      answer: 1,
      explanation:
        '`useTransition` marks the wrapped state update as non-urgent so urgent updates like typing can interrupt it.',
    },
    {
      key: 'react-19:q02',
      kind: 'QUIZ',
      prompt:
        'A click handler runs `setCount(count + 1)` three times in a row, starting with `count` equal to 0. What is `count` on the next render?',
      options: ['3', '0', '2', '1'],
      answer: 3,
      explanation:
        'Each call uses the same `count` value from that render (0), so all three set it to 1.',
    },
    {
      key: 'react-19:q03',
      kind: 'QUIZ',
      prompt: 'What does `useOptimistic` give you?',
      options: [
        'An instant UI value that settles when the action ends',
        'A way to subscribe to server state from any component',
        'A debounced setter for fast-changing form fields',
        'A way to memoize an expensive computed value',
      ],
      answer: 0,
      explanation:
        'It shows the expected result right away and reverts or confirms once the real result arrives.',
    },
    {
      key: 'react-19:q04',
      kind: 'QUIZ',
      prompt: 'Which scenario is `<Suspense>` primarily meant to handle?',
      options: [
        'Catching errors that are thrown while rendering a child',
        'Lazily hydrating server HTML after the page loads',
        'Showing a fallback while a child waits on data or code',
        'Caching server responses between separate requests',
      ],
      answer: 2,
      explanation:
        'Suspense displays its fallback until the suspended children are ready, then reveals them.',
    },
    {
      key: 'react-19:q05',
      kind: 'QUIZ',
      prompt:
        'With React Compiler enabled, when might you still write `useMemo` or `useCallback` by hand?',
      options: [
        'Never, because the compiler covers every possible case in any app',
        'When you need a stable identity, like an effect dependency',
        'Whenever a component receives any props from a parent',
        'Only inside class components in legacy codebases',
      ],
      answer: 1,
      explanation:
        'The compiler memoizes automatically in most code, but manual memoization remains an escape hatch for precise control.',
    },
    {
      key: 'react-19:q06',
      kind: 'QUIZ',
      prompt: 'Which statement about `use(promise)` in React 19 is correct?',
      options: [
        'It suspends until the promise resolves and may be called inside an `if`',
        'It follows the same rule as `useState` and must never be inside an `if` or loop',
        'It only works inside event handlers, never during render',
        'It returns the promise object itself without waiting',
      ],
      answer: 0,
      explanation:
        'Unlike other hooks, `use` can be called conditionally, and it suspends the component while the promise is pending.',
    },
    {
      key: 'react-19:q07',
      kind: 'RAPID_FIRE',
      prompt: 'Inside a child component, props are...',
      options: ['mutable', 'global', 'read-only', 'always optional'],
      answer: 2,
      explanation: 'A component must treat its props as read-only inputs and never change them.',
    },
    {
      key: 'react-19:q08',
      kind: 'RAPID_FIRE',
      prompt: 'JSX is syntax sugar for...',
      options: [
        'createElement or jsx function calls',
        '`document.write` calls',
        'HTML strings set through `innerHTML`',
        'Web Component constructors',
      ],
      answer: 0,
      explanation: 'The compiler turns JSX tags into function calls that build React elements.',
    },
    {
      key: 'react-19:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Items in a rendered list need a stable...',
      options: ['`ref`', '`name`', 'array index only', '`key`'],
      answer: 3,
      explanation: 'A stable `key` lets React match list items between renders correctly.',
    },
    {
      key: 'react-19:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Where must you call `useState` and `useEffect`?',
      options: [
        'Inside loops that run once per list item',
        'At the top level of components and hooks',
        'Inside click handlers or timer callbacks',
        'Inside `if` branches that check props',
      ],
      answer: 1,
      explanation: 'Hooks must run in the same order on every render, so they go at the top level.',
    },
    {
      key: 'react-19:q11',
      kind: 'RAPID_FIRE',
      prompt: 'When does an effect cleanup function run?',
      options: [
        'Only after the first render',
        'Before the component renders',
        'Never, unless you call it yourself',
        'Before each re-run and on unmount',
      ],
      answer: 3,
      explanation: 'React runs the previous cleanup before re-running the effect and on unmount.',
    },
    {
      key: 'react-19:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What happens when you change `ref.current`?',
      options: [
        'It triggers a re-render right away',
        'It starts a low priority transition',
        'It does not trigger a re-render',
        'It resets back on every render',
      ],
      answer: 2,
      explanation:
        'Refs are mutable boxes that React does not watch, so changing one does not re-render.',
    },
  ],
  reasoning: [
    {
      key: 'react-19:r01',
      prompt:
        'You build a Kanban board where dragging a card to another column should feel instant, but the save request can fail. Explain how you would use `useOptimistic` here, what the user sees if the save fails, and why this is better than waiting for the server before moving the card.',
      rubric: [
        'Shows the card in its new column immediately using an optimistic value tied to the real state.',
        'Runs the save as an async action inside a transition or form action so the optimistic value is temporary.',
        'Explains that when the action finishes or fails, the UI falls back to the real state, so the card returns on failure.',
        'Mentions telling the user about the failure, for example with an error message.',
        'Contrasts with waiting for the server, which makes the interface feel slow and unresponsive.',
      ],
    },
    {
      key: 'react-19:r02',
      prompt:
        'A component fetches data in `useEffect`, stores it in state, and shows a spinner. Explain how you would redesign it with `use()` and Suspense, where you would place the boundary, and what you gain or must take care of.',
      rubric: [
        'Passes a promise created outside the render path, such as from a parent or cache, into `use()`.',
        'Wraps the component in a Suspense boundary with a fallback, chosen at a sensible level of the layout.',
        'Notes that creating a new promise on every render causes a loop, so the promise must be stable.',
        'Mentions error handling with an error boundary, and less state and effect code as the gain.',
      ],
    },
  ],
};
