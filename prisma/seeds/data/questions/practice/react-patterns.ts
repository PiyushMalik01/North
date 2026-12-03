import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'react-patterns',
  choice: [
    {
      key: 'react-patterns:p01',
      kind: 'QUIZ',
      prompt: 'After the user clicks Buy, you need to send `track("buy")`. Where does this belong?',
      options: [
        'In a `useEffect` that watches a `bought` flag',
        'In the click handler, because the click caused it',
        'Inside `useMemo` so that it runs only one time per render',
        'In the render body of the component',
      ],
      answer: 1,
      explanation:
        'Work caused by a user action belongs in the event handler, and effects are for syncing with outside systems.',
    },
    {
      key: 'react-patterns:p02',
      kind: 'QUIZ',
      prompt:
        'A list renders `<Row key={index} />`, each row with an input. After deleting the first row, the inputs show the wrong text. Why?',
      options: [
        'Inputs cannot hold their own state when used inside lists',
        'The key prop must be a string and an index is a number',
        'Deleting an item always remounts the whole list',
        'Index keys shift, so rows end up with the wrong state',
      ],
      answer: 3,
      explanation:
        'When keys are positions, a deleted item makes React attach old state to a different row.',
    },
    {
      key: 'react-patterns:p03',
      kind: 'QUIZ',
      prompt: 'A custom hook `useWindowSize` is used in two components. Do they share its state?',
      options: [
        'Yes, hooks share state across components by default',
        'Yes, but only inside the same parent',
        'No, each call gets its own separate state',
        'No, a hook can only be used in one component',
      ],
      answer: 2,
      explanation:
        'State inside a custom hook belongs to the component that calls it, so two callers do not share it.',
    },
    {
      key: 'react-patterns:p04',
      kind: 'RAPID_FIRE',
      prompt:
        'An input whose value is set by React state and changed through `onChange` is called what?',
      options: ['A controlled input', 'An uncontrolled input', 'A pure input', 'A ref input'],
      answer: 0,
      explanation: 'A controlled input gets its value from React state on every render.',
    },
    {
      key: 'react-patterns:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which hook suits state with many related updates handled by one function?',
      options: ['`useMemo`', '`useReducer`', '`useCallback`', '`useLayoutEffect`'],
      answer: 1,
      explanation: 'useReducer collects the update logic into a single reducer function.',
    },
    {
      key: 'react-patterns:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What is `children` inside a component?',
      options: [
        'A list of the hooks that the component calls',
        'A copy of the state of the parent component',
        'What is nested between its opening and closing tags',
        'The props that its child component receives',
      ],
      answer: 2,
      explanation: 'children is the special prop that holds the JSX placed between the tags.',
    },
  ],
};
