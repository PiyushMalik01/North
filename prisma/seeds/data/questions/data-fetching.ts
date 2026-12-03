import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'data-fetching',
  choice: [
    {
      key: 'data-fetching:q01',
      kind: 'QUIZ',
      prompt:
        'A component calls `useQuery({ queryKey: ["todos", filter], queryFn: () => fetchTodos(filter) })`. The user switches `filter` from `open` to `done`. What happens?',
      options: [
        'The cached `open` data is overwritten by the new result',
        'A new cache entry is created and fetched for `done`',
        'Nothing, because the query function has not changed',
        'The query refetches only after a manual invalidation',
      ],
      answer: 1,
      explanation:
        'The query key is the cache identity, so a new key value means a new cache entry while the old one stays cached.',
    },
    {
      key: 'data-fetching:q02',
      kind: 'QUIZ',
      prompt:
        'You write an optimistic update with `useMutation`. What should `onMutate` return so that `onError` can roll back a failed request?',
      options: [
        'The response the server will send back',
        'A promise that resolves after the refetch',
        'The query key that needs to be invalidated',
        'A snapshot of the previous cached data',
      ],
      answer: 3,
      explanation:
        'Whatever onMutate returns is passed to onError as context, so returning the old cache data lets you restore it.',
    },
    {
      key: 'data-fetching:q03',
      kind: 'QUIZ',
      prompt:
        'A screen has a modal open flag, the selected sidebar tab, and a list of users loaded from an API. Which state belongs in Zustand?',
      options: [
        'The modal open flag and the selected tab',
        'The list of users loaded from the API',
        'The modal flag and the list of users',
        'Nothing, all of it belongs in TanStack Query',
      ],
      answer: 0,
      explanation:
        'UI-only state that the server does not own fits a small client store, while fetched data is server state and belongs in a query cache.',
    },
    {
      key: 'data-fetching:q04',
      kind: 'QUIZ',
      prompt:
        'A query is set up with `staleTime: 60000`. The component unmounts, then mounts again 10 seconds later. What happens on the remount?',
      options: [
        'A loading spinner shows while the data is fetched again',
        'Cached data shows and a background refetch starts at once',
        'Cached data shows and no network request is made',
        'It throws, because the cache entry was already removed',
      ],
      answer: 2,
      explanation:
        'Data younger than staleTime counts as fresh, and unused entries are kept for gcTime (5 minutes by default), so no request is needed.',
    },
    {
      key: 'data-fetching:q05',
      kind: 'QUIZ',
      prompt:
        'You are building an infinite scroll feed that loads one page of posts at a time. Which hook fits, and what shape does its data have?',
      options: [
        '`useQuery`, one result that is replaced on each fetch',
        '`useInfiniteQuery`, a `pages` array that grows',
        '`useMutation`, an array of every earlier response',
        '`useSuspenseQuery`, one merged array of all posts',
      ],
      answer: 1,
      explanation:
        'useInfiniteQuery tracks a page param and keeps each fetched page in data.pages so you can append the next one.',
    },
    {
      key: 'data-fetching:q06',
      kind: 'QUIZ',
      prompt:
        'A mutation creates a todo, but the list cached under `["todos", "open"]` still shows the old data. What is the best call in `onSuccess`?',
      options: [
        'Call `refetch` on every single query in the app',
        'Call `setQueryData` with an empty array for `["todos"]`',
        'Reload the page with `window.location.reload()`',
        'Call `invalidateQueries` on the `["todos"]` prefix',
      ],
      answer: 3,
      explanation:
        'invalidateQueries matches every key that starts with the prefix and refetches the ones in use, so only the affected lists reload.',
    },
    {
      key: 'data-fetching:q07',
      kind: 'RAPID_FIRE',
      prompt: 'TanStack Query is built to manage which kind of state?',
      options: [
        'Server state cached on the client',
        'Form input values while the user types',
        'Which modal or sidebar tab is open',
        'URL search parameters and hash',
      ],
      answer: 0,
      explanation:
        'It caches, deduplicates and refreshes data that lives on a server, rather than UI-only state.',
    },
    {
      key: 'data-fetching:q08',
      kind: 'RAPID_FIRE',
      prompt: 'What is the default `staleTime` in TanStack Query?',
      options: [
        '5 minutes, then it goes stale',
        '1 hour, then it goes stale',
        '0, so data is stale at once',
        'Infinity, so it never goes stale',
      ],
      answer: 2,
      explanation:
        'By default cached data is considered stale immediately, so it can refetch on mount or window focus.',
    },
    {
      key: 'data-fetching:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which hook is meant for a POST, PUT or DELETE request?',
      options: ['`useQuery`', '`useEffect`', '`useInfiniteQuery`', '`useMutation`'],
      answer: 3,
      explanation: 'useMutation is for writes, while the query hooks are for reading data.',
    },
    {
      key: 'data-fetching:q10',
      kind: 'RAPID_FIRE',
      prompt: 'How do you read one field from a Zustand store without extra re-renders?',
      options: [
        'Pass a selector: `useStore((s) => s.count)`',
        'Call `useStore.getField("count")` in render',
        'Wrap the app in a `<Provider>` and use context',
        'Call `useStore().select("count")`',
      ],
      answer: 0,
      explanation:
        'A selector subscribes the component only to that slice, so unrelated store changes do not re-render it.',
    },
    {
      key: 'data-fetching:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What does a `queryKey` identify?',
      options: [
        'The HTTP method that is used',
        'The component that owns the data',
        'The cache entry for that data',
        'The endpoint URL of the request',
      ],
      answer: 2,
      explanation: 'The key is how the cache looks up, shares and invalidates an entry.',
    },
    {
      key: 'data-fetching:q12',
      kind: 'RAPID_FIRE',
      prompt: 'By default, what happens when the browser window regains focus?',
      options: [
        'Nothing, focus refetching is off until enabled',
        'Stale queries refetch in the background',
        'The whole cache is cleared and rebuilt',
        'Only mutations are retried',
      ],
      answer: 1,
      explanation:
        'refetchOnWindowFocus is on by default, and it refetches only stale active queries.',
    },
  ],
  reasoning: [
    {
      key: 'data-fetching:r01',
      prompt:
        'A feed page loads posts with `useState` and `useEffect`. Users report that the same request fires twice, that a liked post shows the old count after navigating away and back, and that a spinner flashes on every visit. Explain what is causing each symptom, how you would move the page to TanStack Query, and which state you would keep outside it.',
      rubric: [
        'Identifies that the effect approach has no shared cache, so remounts and duplicate calls refetch from scratch and show a spinner.',
        'Explains that a query key lets the cache dedupe and reuse data across mounts, with staleTime controlling how fresh it stays.',
        'Describes replacing the effect with useQuery and the like action with useMutation that invalidates or updates the feed key.',
        'Names filter, modal or similar UI-only state as the part that stays in a store such as Zustand or local state.',
      ],
    },
    {
      key: 'data-fetching:r02',
      prompt:
        'You add an optimistic like button. The count must go up at once, but the request sometimes fails, and users can tap quickly several times. Walk through what you do before the request, when it fails, and when it settles, and explain why each step is needed to avoid a wrong count on screen.',
      rubric: [
        'Cancels in-flight queries for that key before the optimistic write so a late refetch cannot overwrite it.',
        'Saves a snapshot of the previous cache data and writes the new value into the cache immediately.',
        'On error, restores the snapshot so the screen returns to the true server value.',
        'On settle, invalidates or refetches the query so the cache matches the server whether it succeeded or failed.',
      ],
    },
  ],
};
