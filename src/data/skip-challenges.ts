/**
 * Skip challenges: the short checks on the diagnostic page.
 *
 * A holding file. These questions ship their answers to the browser, so a pass
 * here is not evidence of anything and is not recorded: it changes nothing on
 * the skill tree. They stay here, keyed by skill slug, until the assessment
 * engine moves them into the server-side question bank and grades them there.
 */

export interface SkipChallengeQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface SkipChallenge {
  passingScore: number;
  questions: SkipChallengeQuestion[];
  codeTaskBrief?: string;
}

export const skipChallenges: Record<string, SkipChallenge> = {
  'web-platform': {
    passingScore: 3,
    questions: [
      {
        id: 'q1',
        prompt: 'Which HTTP feature lets a server push multiple resources over one connection?',
        options: ['HTTP/1.1 pipelining', 'HTTP/2 multiplexing', 'WebSockets', 'gRPC streaming'],
        correctIndex: 1,
      },
      {
        id: 'q2',
        prompt: 'What does `Cache-Control: stale-while-revalidate=60` do?',
        options: [
          'Drops cache after 60s',
          'Serves stale content for 60s while revalidating in the background',
          'Refreshes every 60s no matter what',
          'Blocks the response for 60s',
        ],
        correctIndex: 1,
      },
      {
        id: 'q3',
        prompt: 'A CDN edge node is closest to which party?',
        options: ['Origin server', 'Database', 'End user', 'DNS root'],
        correctIndex: 2,
      },
      {
        id: 'q4',
        prompt: 'Critical Rendering Path bottlenecks usually involve which assets?',
        options: ['JSON', 'Render-blocking CSS and synchronous JS', 'Fonts (always)', 'Images'],
        correctIndex: 1,
      },
    ],
  },
  'react-19': {
    passingScore: 3,
    questions: [
      {
        id: 'q1',
        prompt: 'Which hook lets you mark a state update as non-urgent so the UI stays responsive?',
        options: ['useDeferredValue', 'useTransition', 'useLayoutEffect', 'useId'],
        correctIndex: 1,
      },
      {
        id: 'q2',
        prompt: 'After React Compiler, when do you still need manual useMemo?',
        options: [
          'Always - the compiler is a hint',
          'Only when the compiler bails out (unknown referential identity)',
          'Never - the compiler handles every case',
          'Only on the server',
        ],
        correctIndex: 1,
      },
      {
        id: 'q3',
        prompt: 'What does `useOptimistic` give you?',
        options: [
          'A way to subscribe to server state',
          'An immediate UI value that resolves to the real one when the async action completes',
          'A debounced state setter',
          'A way to memoize a value',
        ],
        correctIndex: 1,
      },
      {
        id: 'q4',
        prompt: '<Suspense> primarily handles which scenario?',
        options: [
          'Error boundaries',
          'Showing a fallback while a child is loading data or code',
          'Lazy hydration',
          'Server-side caching',
        ],
        correctIndex: 1,
      },
    ],
  },
  'nextjs-app-router': {
    passingScore: 3,
    questions: [
      {
        id: 'q1',
        prompt: 'In a Server Component, where does the data fetch run?',
        options: [
          'In the browser, before hydration',
          'On the server, before HTML is sent',
          'In a Web Worker',
          'After hydration, in useEffect',
        ],
        correctIndex: 1,
      },
      {
        id: 'q2',
        prompt: 'Which directive marks a function as a Server Action?',
        options: ["'use cache'", "'use action'", "'use server'", "'use rsc'"],
        correctIndex: 2,
      },
      {
        id: 'q3',
        prompt: 'A component needs onClick handlers and useState. Server or Client?',
        options: [
          'Server - handlers attach after hydration',
          'Client - Server Components cannot use event handlers or state',
          'Either, with Suspense',
          'Depends on default export',
        ],
        correctIndex: 1,
      },
      {
        id: 'q4',
        prompt: 'After a Server Action mutates data, what refreshes the listing?',
        options: [
          'router.refresh() inside the action',
          'Throw and let Next.js retry',
          'revalidatePath() or revalidateTag() inside the action',
          'Set a cookie and reload',
        ],
        correctIndex: 2,
      },
    ],
    codeTaskBrief:
      'Write a Server Action that takes a postId, deletes it from a mock store, and revalidates the /posts path.',
  },
};

export function hasSkipChallenge(slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(skipChallenges, slug);
}
