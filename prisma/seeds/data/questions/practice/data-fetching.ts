import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'data-fetching',
  choice: [
    {
      key: 'data-fetching:p01',
      kind: 'QUIZ',
      prompt:
        'A query is `useQuery({ queryKey: ["user", id], queryFn: loadUser, enabled: !!id })` and `id` is `undefined`. What happens?',
      options: [
        'It fetches with `undefined` and retries three times',
        'It throws an error during render',
        'It does not fetch until `id` has a value',
        'It fetches once and then pauses for a minute',
      ],
      answer: 2,
      explanation: 'The enabled option stops a query from running while its condition is false.',
    },
    {
      key: 'data-fetching:p02',
      kind: 'QUIZ',
      prompt:
        'A paginated table goes blank for a moment every time the user clicks Next page. Which `useQuery` option keeps the old page on screen until the new one arrives?',
      options: [
        '`placeholderData: keepPreviousData`',
        '`refetchOnReconnect: false`',
        '`structuralSharing: false`',
        '`notifyOnChangeProps: "all"`',
      ],
      answer: 0,
      explanation:
        'keepPreviousData shows the last result as placeholder data while the next page loads.',
    },
    {
      key: 'data-fetching:p03',
      kind: 'QUIZ',
      prompt: 'In a Zustand store, how do you add one to `count` based on its previous value?',
      options: [
        '`set((state) => state.count + 1)`',
        '`set((state) => { state.count += 1 })`',
        '`set({ count: this.count + 1 })`',
        '`set((s) => ({ count: s.count + 1 }))`',
      ],
      answer: 3,
      explanation:
        'set accepts a function that receives the current state and returns the part to change.',
    },
    {
      key: 'data-fetching:p04',
      kind: 'RAPID_FIRE',
      prompt: 'How do you read the current Zustand state outside a React component?',
      options: [
        '`useStore.get()`',
        '`useStore.getState()`',
        '`useStore.read()`',
        '`useStore.current()`',
      ],
      answer: 1,
      explanation: 'getState returns the store state without needing a hook.',
    },
    {
      key: 'data-fetching:p05',
      kind: 'RAPID_FIRE',
      prompt: 'In `useInfiniteQuery`, which option tells it how to find the next page?',
      options: [
        '`getNextPageIndex`',
        '`getNextCursorParam`',
        '`getNextPageParam`',
        '`fetchNextPageParam`',
      ],
      answer: 2,
      explanation:
        'getNextPageParam reads the last page and returns the parameter for the next request.',
    },
    {
      key: 'data-fetching:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which function returned by `useMutation` starts the request?',
      options: ['`trigger`', '`execute`', '`submit`', '`mutate`'],
      answer: 3,
      explanation: 'You call mutate with the variables to run the mutation function.',
    },
  ],
};
