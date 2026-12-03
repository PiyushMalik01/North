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
        'A user leaves a page and returns a few seconds later. The query uses the default `staleTime`. What does the user see?',
      options: [
        'The cached data at once, while a refetch runs in the background',
        'A loading spinner until the background refetch has finished',
        'Nothing at all, because leaving the page deletes the cache',
        'The cached data, and no refetch is ever started for it',
      ],
      answer: 0,
      explanation:
        'With the default staleTime of zero the cached data is shown first and then refreshed.',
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
      prompt: 'Which `useQuery` option stops a refetch every time the window regains focus?',
      options: [
        '`retryOnMount: false`',
        '`refetchOnWindowFocus: false`',
        '`refetchOnMount: true`',
        '`networkMode: "always"`',
      ],
      answer: 1,
      explanation:
        'refetchOnWindowFocus controls whether stale queries refresh when the user returns to the tab.',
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
