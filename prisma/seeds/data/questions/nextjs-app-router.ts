import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'nextjs-app-router',
  choice: [
    {
      key: 'nextjs-app-router:q01',
      kind: 'QUIZ',
      prompt: 'In a Server Component, where does a data fetch in the component body run?',
      options: [
        'In the browser, before hydration starts',
        'On the server, before the HTML is sent',
        'In a Web Worker started by the page',
        'In the browser, inside a useEffect call',
      ],
      answer: 1,
      explanation:
        'Server Components render on the server, so their awaited data is ready before the HTML reaches the browser.',
    },
    {
      key: 'nextjs-app-router:q02',
      kind: 'QUIZ',
      prompt: 'Which directive marks a function as a Server Action?',
      options: ['`"use cache"`', '`"use action"`', '`"use rsc"`', '`"use server"`'],
      answer: 3,
      explanation:
        'The "use server" directive marks functions that run on the server and can be called from forms.',
    },
    {
      key: 'nextjs-app-router:q03',
      kind: 'QUIZ',
      prompt:
        'A component needs `onClick` handlers and `useState`. Should it be a Server or Client Component?',
      options: [
        'Client, because Server Components cannot use handlers or state',
        'Server, because handlers attach to the HTML after hydration happens',
        'Either one, as long as it sits inside a Suspense boundary',
        'It depends on whether the file has a default export',
      ],
      answer: 0,
      explanation:
        'Event handlers and state hooks need the browser, so the component must be marked "use client".',
    },
    {
      key: 'nextjs-app-router:q04',
      kind: 'QUIZ',
      prompt: 'After a Server Action changes data, what makes the listing show the new data?',
      options: [
        'Calling `router.refresh()` inside the action',
        'Throwing an error so Next.js retries the page render',
        'Calling `revalidatePath()` or `revalidateTag()`',
        'Setting a cookie and reloading the page',
      ],
      answer: 2,
      explanation:
        'revalidatePath and revalidateTag mark cached data as stale so the next render fetches it again.',
    },
    {
      key: 'nextjs-app-router:q05',
      kind: 'QUIZ',
      prompt:
        'A page awaits a slow query at the top of its component, so nothing shows until it finishes. Which change lets the rest of the page stream right away?',
      options: [
        'Add `export const dynamic = "force-static"` to the page module file',
        'Move the slow fetch into a child component inside `<Suspense>`',
        'Wrap the default export of the page in `React.memo`',
        'Call the slow query inside `generateMetadata` instead',
      ],
      answer: 1,
      explanation:
        'A Suspense boundary lets Next.js send the shell first and stream the slow child when its data arrives.',
    },
    {
      key: 'nextjs-app-router:q06',
      kind: 'QUIZ',
      prompt:
        'A payment provider needs to send webhooks to your Next.js app over HTTP. What do you write?',
      options: [
        'A Server Action in a `"use server"` file',
        'A Server Component that reads `searchParams`',
        'A `layout.tsx` file that returns JSON to callers',
        'A `route.ts` file that exports a `POST` handler',
      ],
      answer: 3,
      explanation:
        'Route handlers expose real HTTP endpoints for external callers, while Server Actions are meant for your own UI.',
    },
    {
      key: 'nextjs-app-router:q07',
      kind: 'RAPID_FIRE',
      prompt: 'By default, App Router components are...',
      options: ['Server Components', 'Client Components', 'static HTML only', 'edge functions'],
      answer: 0,
      explanation: 'Components are Server Components unless a file is marked "use client".',
    },
    {
      key: 'nextjs-app-router:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which file is a shared UI wrapper that persists across child routes?',
      options: ['`page.tsx`', '`route.ts`', '`layout.tsx`', '`loading.tsx`'],
      answer: 2,
      explanation: 'A layout stays mounted while the user moves between its child routes.',
    },
    {
      key: 'nextjs-app-router:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which file provides the fallback shown while a segment streams in?',
      options: ['`error.tsx`', '`not-found.tsx`', '`route.ts`', '`loading.tsx`'],
      answer: 3,
      explanation: 'loading.tsx wraps the segment in Suspense and renders while it loads.',
    },
    {
      key: 'nextjs-app-router:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which folder name creates a dynamic route segment?',
      options: ['`[name]`', '`(name)`', '`{name}`', '`<name>`'],
      answer: 0,
      explanation:
        'Square brackets capture a dynamic segment, while parentheses make a route group.',
    },
    {
      key: 'nextjs-app-router:q11',
      kind: 'RAPID_FIRE',
      prompt: 'Which file renders when a segment throws an error during rendering?',
      options: ['`loading.tsx`', '`template.tsx`', '`error.tsx`', '`not-found.tsx`'],
      answer: 2,
      explanation: 'error.tsx is the error boundary for its segment and its children.',
    },
    {
      key: 'nextjs-app-router:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which file wraps its children like a layout but remounts on every navigation?',
      options: ['`layout.tsx`', '`template.tsx`', '`default.tsx`', '`not-found.tsx`'],
      answer: 1,
      explanation: 'A template creates a fresh instance on each navigation, unlike a layout.',
    },
  ],
  reasoning: [
    {
      key: 'nextjs-app-router:r01',
      prompt:
        'You build a blog post page. The article text rarely changes, but the comments change all the time and need the current user. Explain how you would split the page so the article appears instantly and the comments still stay fresh, and what the visitor sees while the comments load.',
      rubric: [
        'Keeps the article and header in the static shell that can be prerendered, and moves the comments into their own component.',
        'Wraps the dynamic comments in a Suspense boundary with a fallback so the shell is sent first.',
        'Explains that the comments stream in afterwards, so the visitor sees the article and a placeholder until the data arrives.',
        'Mentions that the shell can be served fast because only the comments depend on request-time data.',
      ],
    },
    {
      key: 'nextjs-app-router:r02',
      prompt:
        'A product page has a swipeable image gallery, a price, a description, and an add-to-cart form that must save to the database. Decide which parts should be Server Components and which Client Components, how the form should write data, and why you placed the boundary where you did.',
      rubric: [
        'Makes the gallery a Client Component because swiping needs event handlers and local state.',
        'Keeps price and description as Server Components that read data directly without sending extra JavaScript.',
        'Uses a Server Action for the add-to-cart write and revalidates affected data afterwards.',
        'Explains that the "use client" boundary is kept as low as possible so only interactive parts ship JavaScript.',
      ],
    },
  ],
};
