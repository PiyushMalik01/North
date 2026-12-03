import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'react-19',
  choice: [
    {
      key: 'react-19:p01',
      kind: 'QUIZ',
      prompt: 'In React 19, how can a function component receive a `ref` from its parent?',
      options: [
        'As a normal prop named `ref`, with no `forwardRef`',
        'Only by wrapping it in `forwardRef`, as before',
        'Only through `useImperativeHandle` with a string ref',
        'It cannot, because refs only work on class components',
      ],
      answer: 0,
      explanation:
        'React 19 passes ref to function components as a regular prop, so forwardRef is no longer required.',
    },
    {
      key: 'react-19:p02',
      kind: 'QUIZ',
      prompt:
        'In `const [state, formAction, isPending] = useActionState(saveAction, null)`, what is `state` after the action finishes?',
      options: [
        'The `FormData` that the user submitted',
        'Always `null`, the starting value',
        'The value that the action returned',
        'A Promise of the server response',
      ],
      answer: 2,
      explanation: 'useActionState keeps the latest result returned by the action as its state.',
    },
    {
      key: 'react-19:p03',
      kind: 'QUIZ',
      prompt:
        'An effect fetches data for `userId` but has `[]` as its dependencies. The user opens another profile and the old data stays. Why?',
      options: [
        'React caches the result of every `fetch` call for the session',
        'It ran once, because `userId` is missing from the dependency array',
        'Effects run only on the first render and never again, whatever you list',
        '`setState` cannot be called from inside an effect at all',
      ],
      answer: 1,
      explanation:
        'An effect re-runs only when a listed dependency changes, so a value it uses must be in the array.',
    },
    {
      key: 'react-19:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which hook reads a value from a context?',
      options: ['`useReducer`', '`useMemo`', '`useLayoutEffect`', '`useContext`'],
      answer: 3,
      explanation: 'useContext returns the current value of the nearest matching provider.',
    },
    {
      key: 'react-19:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which line adds an item to list state without mutating it?',
      options: [
        '`setList([...list, item])`',
        '`list.push(item); setList(list)`',
        '`setList(list.push(item))`',
        '`list[list.length] = item`',
      ],
      answer: 0,
      explanation: 'Creating a new array lets React see a changed value and re-render.',
    },
    {
      key: 'react-19:p06',
      kind: 'RAPID_FIRE',
      prompt:
        'Which hook gives an id that is stable between server and client renders, for linking labels to inputs?',
      options: ['`useRef`', '`useId`', '`useKey`', '`useMemo`'],
      answer: 1,
      explanation: 'useId generates a unique id that matches on the server and in the browser.',
    },
  ],
};
