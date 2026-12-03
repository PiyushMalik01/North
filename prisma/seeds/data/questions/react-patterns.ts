import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'react-patterns',
  choice: [
    {
      key: 'react-patterns:q01',
      kind: 'QUIZ',
      prompt:
        'One context holds `{ user, theme, setTheme }`. Components that read only `user` re-render whenever the theme changes. What is the best fix?',
      options: [
        'Store the context value in a `useRef` and read `ref.current`',
        'Split it into contexts for values that change independently',
        'Move the whole value into localStorage and read it back',
        'Give each consumer component a unique index as its key',
      ],
      answer: 1,
      explanation:
        'Every consumer re-renders when its context value changes, so unrelated data belongs in separate contexts.',
    },
    {
      key: 'react-patterns:q02',
      kind: 'QUIZ',
      prompt:
        "A component runs `useEffect(() => { setFull(first + ' ' + last); }, [first, last])`. What is the better design?",
      options: [
        'Add more values to the effect dependency array',
        'Switch the effect to `useLayoutEffect` so it runs sooner',
        'Replace the state with `useReducer` and dispatch actions',
        'Compute it during render as a plain `const` variable',
      ],
      answer: 3,
      explanation:
        'Derived values should be calculated while rendering, which avoids an extra render and stale state.',
    },
    {
      key: 'react-patterns:q03',
      kind: 'QUIZ',
      prompt:
        'A chart component sometimes throws while rendering. You want the rest of the page to keep working. What do you use?',
      options: [
        'An error boundary around that subtree with a fallback',
        'A `try/catch` around the JSX the component returns',
        'A `useEffect` with a catch block around the chart code',
        'A `Suspense` boundary with a fallback around the chart',
      ],
      answer: 0,
      explanation:
        'Error boundaries catch errors thrown during rendering of their children, which `try/catch` in JSX cannot.',
    },
    {
      key: 'react-patterns:q04',
      kind: 'QUIZ',
      prompt:
        'In `<Tabs><Tabs.List /><Tabs.Panel /></Tabs>`, how do the sub-components share the active tab?',
      options: [
        'Through a module-level global variable that all parts import',
        'By passing props through every single child manually',
        'Through a context the parent provides and the parts read',
        'Only by reading the URL query string on every render',
      ],
      answer: 2,
      explanation:
        'Compound components share implicit state through context, so users compose the parts freely.',
    },
    {
      key: 'react-patterns:q05',
      kind: 'QUIZ',
      prompt: 'How do you validate a react-hook-form form with a Zod schema?',
      options: [
        'Call `schema.parse` inside every `onChange` handler by hand',
        'Pass `zodResolver(schema)` as the `resolver` of `useForm`',
        'Use Zod directly instead of `useForm` for the whole form',
        'Put the schema object in the `defaultValues` option',
      ],
      answer: 1,
      explanation:
        'The resolver connects the schema to the form so validation and error messages come from it.',
    },
    {
      key: 'react-patterns:q06',
      kind: 'QUIZ',
      prompt: 'What makes `useDebounce(value, 300)` a custom hook rather than a plain function?',
      options: [
        'Its name starts with `use` and it calls other hooks',
        'It is registered in the React config file as a hook',
        'It must return JSX and be wrapped in `React.memo`',
        'It has to live in its own separate npm package',
      ],
      answer: 0,
      explanation:
        'A custom hook is a function named `use...` that calls hooks, so it must follow the rules of hooks.',
    },
    {
      key: 'react-patterns:q07',
      kind: 'RAPID_FIRE',
      prompt: '`useEffect` with no dependency array runs...',
      options: [
        'before each render',
        'only on the first mount',
        'after every render',
        'only on final unmount',
      ],
      answer: 2,
      explanation: 'Without a dependency array, the effect runs after every render.',
    },
    {
      key: 'react-patterns:q08',
      kind: 'RAPID_FIRE',
      prompt: 'To cache an expensive computed value between renders you use...',
      options: ['`useMemo`', '`useState`', '`useRef`', '`useId`'],
      answer: 0,
      explanation: '`useMemo` caches a calculated value until its dependencies change.',
    },
    {
      key: 'react-patterns:q09',
      kind: 'RAPID_FIRE',
      prompt: 'The rules of hooks say to call them...',
      options: ['conditionally', 'inside loops', 'inside nested functions', 'at the top level'],
      answer: 3,
      explanation: 'Hooks must run in the same order every render, so they cannot be conditional.',
    },
    {
      key: 'react-patterns:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which can implement an error boundary directly?',
      options: [
        'A function component wrapped in `try/catch`',
        'A class with `getDerivedStateFromError`',
        'A custom hook that wraps `useEffect`',
        'An `onClick` handler on the parent',
      ],
      answer: 1,
      explanation: 'React supports error boundaries only through class lifecycle methods.',
    },
    {
      key: 'react-patterns:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What does `useCallback(fn, deps)` return?',
      options: [
        'A cached computed value',
        'A new memoized component',
        'A promise of the function',
        'A cached function',
      ],
      answer: 3,
      explanation:
        '`useCallback` returns the same function instance until its dependencies change.',
    },
    {
      key: 'react-patterns:q12',
      kind: 'RAPID_FIRE',
      prompt: 'What happens when you change the `key` of a component?',
      options: [
        'Only its props update in place',
        'Nothing changes on the screen at all',
        'It remounts with fresh state',
        'It becomes memoized by React',
      ],
      answer: 2,
      explanation: 'A different key makes React treat it as a new component and reset its state.',
    },
  ],
  reasoning: [
    {
      key: 'react-patterns:r01',
      prompt:
        'A teammate sees a slow, long list and wants to wrap every component in `memo` and every value in `useMemo`. Explain how you would decide what to optimise, how you would measure it, and what React Compiler changes about this advice.',
      rubric: [
        'Measures first, for example with the React Profiler, instead of guessing or memoizing everything.',
        'Finds the real cause, such as expensive renders, unstable props or a long list that needs virtualization.',
        'Says memoization has a cost and is pointless when props change on every render anyway.',
        'Explains that the compiler memoizes automatically in most cases, so manual memo is for specific leftovers.',
      ],
    },
    {
      key: 'react-patterns:r02',
      prompt:
        'A modal edit form copies `user` props into state with an effect. When the modal is reopened for another user, it briefly shows the old values. Explain what is going wrong and how you would redesign it, including the options you considered.',
      rubric: [
        'Identifies state initialised once plus an effect that syncs after render, causing a stale frame and extra renders.',
        'Proposes a `key` based on the user id so the form remounts with fresh state.',
        'Mentions alternatives such as deriving values during render or a form library with reset on new defaults.',
        'Explains why the effect-sync approach is fragile and the chosen fix removes the extra synchronisation.',
      ],
    },
  ],
};
