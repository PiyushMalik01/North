import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'nextjs-app-router',
  choice: [
    {
      key: 'nextjs-app-router:p01',
      kind: 'QUIZ',
      prompt: 'In a page at `app/blog/[slug]/page.tsx` of Next.js 16, how do you read `slug`?',
      options: [
        '`const { slug } = params;`',
        '`const slug = window.location.slug;`',
        '`const slug = useSlug();`',
        '`const { slug } = await params;`',
      ],
      answer: 3,
      explanation: 'In current Next.js versions params is a Promise, so a page must await it.',
    },
    {
      key: 'nextjs-app-router:p02',
      kind: 'QUIZ',
      prompt: 'A Client Component needs rows from the database. What is the best pattern?',
      options: [
        'Import the database client directly in the Client Component',
        'Fetch in a parent Server Component and pass the rows down as props',
        'Copy the database password into a `NEXT_PUBLIC_` variable for the client',
        'Mark the whole app with `"use client"` so it can query',
      ],
      answer: 1,
      explanation:
        'Server Components can reach the database safely, and props carry the result into client code.',
    },
    {
      key: 'nextjs-app-router:p03',
      kind: 'QUIZ',
      prompt: 'What is the main benefit of `next/link` `<Link href="/about">` over a plain `<a>`?',
      options: [
        'Client side navigation with prefetching of the route',
        'It forces a full page reload for fresh data',
        'It hides the URL from the address bar',
        'It turns the target page into a Server Component for you',
      ],
      answer: 0,
      explanation: 'Link navigates without a full reload and can load the next route in advance.',
    },
    {
      key: 'nextjs-app-router:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which file is the page for the `/` route in the App Router?',
      options: ['`app/index.tsx`', '`app/home.tsx`', '`app/page.tsx`', '`app/root.tsx`'],
      answer: 2,
      explanation:
        'A page.tsx file inside a folder makes that route public, and the top folder is `/`.',
    },
    {
      key: 'nextjs-app-router:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which function sends the user to another route from a Server Component?',
      options: ['`router.go()`', '`navigate()`', '`window.go()`', '`redirect()`'],
      answer: 3,
      explanation:
        'redirect from next/navigation ends rendering and sends the browser to the new path.',
    },
    {
      key: 'nextjs-app-router:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which file is shown when `notFound()` is called?',
      options: ['`not-found.tsx`', '`page-missing.tsx`', '`404.tsx`', '`error.tsx`'],
      answer: 0,
      explanation:
        'The not-found file is the convention for the page shown when a route cannot be found.',
    },
  ],
};
