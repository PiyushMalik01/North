/**
 * Extra learning content for each curriculum node: one verified video (or none),
 * a North study note, a "Say it straight" prompt, and one checkpoint question per lesson.
 *
 * Keys match `curriculum.ts`: node keys are skill slugs, lesson keys are lesson ids.
 * Video URLs were checked against YouTube oEmbed on 2026-12-03.
 */

export type ExtraVideo = { key: string; title: string; url: string; source: string; minutes: number };
export type ExtraCheckpoint = {
  prompt: string;
  options: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
};
export type NodeExtras = {
  videos: ExtraVideo[];
  note: { key: string; title: string; minutes: number; body: string };
  explain: { prompt: string; modelAnswer: string; rubric: string[] };
  checkpoints: Record<string, ExtraCheckpoint>;
};

export const lessonExtras: Record<string, NodeExtras> = {
  // Core

  'web-platform': {
    videos: [
      { key: 'video-1', title: 'What happens when you type a URL into your browser?', url: 'https://www.youtube.com/watch?v=AlkDbnbv7dk', source: 'ByteByteGo', minutes: 5 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: How the web actually works',
      minutes: 4,
      body: `When you type a URL and press Enter, the browser runs a chain of steps before a single pixel appears.
Knowing that chain tells you where the time goes and which fix will actually help.

## From URL to response

- **DNS** turns the hostname into an IP address. The browser, the operating system and resolvers all cache the answer.
- **Connection**: HTTP/1.1 and HTTP/2 run over TCP plus TLS. HTTP/3 runs over QUIC, on UDP, which combines the transport and TLS handshakes.
- **TLS 1.3** needs one round trip to set up a new secure connection.
- **HTTP/2** multiplexes many requests over one connection, so you no longer need to merge everything into one file to dodge connection limits.

## From bytes to pixels

1. HTML is parsed into the DOM, and CSS into the CSSOM.
2. Together they form the render tree, which holds only visible nodes.
3. Layout works out the size and position of every box.
4. Paint fills in pixels, and the compositor stacks the layers.

CSS is render-blocking. A plain \`<script>\` blocks the HTML parser; \`defer\` and \`async\` scripts do not.

## Caching

~~~http
Cache-Control: public, max-age=31536000, immutable
Cache-Control: no-cache
ETag: "v42"
~~~

- The first line suits hashed assets like \`app.3f9a.js\`: the file name changes when the content does.
- The second suits HTML: the browser keeps a copy but must check with the server before using it.
- With an \`ETag\`, the server can answer \`304 Not Modified\` instead of resending the body.
- \`s-maxage\` applies only to shared caches such as a CDN, which serves copies from an edge close to the user.

## Common mistakes

- Reading \`no-cache\` as "do not cache". That is \`no-store\`.
- Giving HTML a long \`max-age\`, so users see a stale page after a deploy.
- Blaming bandwidth when latency, the number of round trips, is the real cost.
- Putting large scripts in the \`<head>\` without \`defer\`.
`,
    },
    explain: {
      prompt: 'In one sentence, what happens between typing a URL and seeing the page?',
      modelAnswer: 'The browser looks up the IP with DNS, opens a secure connection, fetches the HTML over HTTP, then parses, lays out and paints it, using caches to skip work.',
      rubric: ['Says the browser finds the server address (DNS lookup)', 'Says the browser requests the page from the server and gets HTML back', 'Says the browser then turns that HTML into the page you see'],
    },
    checkpoints: {
      l1: {
        prompt: 'Why does a faster broadband plan often barely speed up a typical page load?',
        options: [
          'Browsers cap each download at a fixed speed',
          'Most page loads are limited by latency and round trips, not raw bandwidth',
          'HTTP already compresses everything to almost nothing',
          'DNS answers are always cached',
        ],
        answerIndex: 1,
        explanation: 'A page makes many small requests, each costing round trips. Latency, not bandwidth, is usually the bottleneck, so cutting round trips helps more.',
      },
      l2: {
        prompt: 'What does the browser build by combining the DOM and the CSSOM?',
        options: [
          'The render tree, which layout and paint then use',
          'The JavaScript call stack',
          'The HTTP cache',
          'The list of network requests',
        ],
        answerIndex: 0,
        explanation: 'The render tree joins structure (DOM) with styles (CSSOM) and keeps only visible nodes. Layout and paint work from it.',
      },
      l3: {
        prompt: 'A response has `Cache-Control: no-cache`. What does the browser do with it?',
        options: [
          'Never stores it anywhere',
          'Keeps it for exactly one hour',
          'Stores it, but revalidates with the server before reusing it',
          'Lets only the CDN store it',
        ],
        answerIndex: 2,
        explanation: 'no-cache means "check before use". The server can reply 304 if nothing changed. no-store is the directive that forbids storing.',
      },
      'north-note': {
        prompt: 'What does HTTP/3 run on?',
        options: [
          'TCP with TLS 1.2',
          'WebSockets',
          'Plain TCP without encryption',
          'QUIC, which runs over UDP',
        ],
        answerIndex: 3,
        explanation: 'HTTP/3 uses QUIC over UDP, which merges the transport and TLS handshakes and avoids head-of-line blocking across streams.',
      },
      'video-1': {
        prompt: 'You type a domain you have never visited. What is usually the first network step?',
        options: [
          'Painting a blank page',
          'Sending a POST request to the server',
          'Resolving the domain name to an IP address with DNS',
          'Downloading the site\'s JavaScript',
        ],
        answerIndex: 2,
        explanation: 'The browser cannot connect to a name, only to an address, so DNS resolution comes first, before any TCP or TLS handshake.',
      },
    },
  },

  'html-css-essentials': {
    videos: [
      { key: 'video-1', title: 'Flexbox CSS In 20 Minutes', url: 'https://www.youtube.com/watch?v=JJSoEo8JSnc', source: 'Traversy Media', minutes: 20 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: HTML and CSS essentials',
      minutes: 4,
      body: `Good markup does half the work for you.
Native elements bring keyboard support, focus and screen reader meaning for free, and a clear layout model saves hours of fighting CSS.

## Semantic HTML

- Use landmarks: \`<header>\`, \`<nav>\`, \`<main>\` (one per page), \`<aside>\`, \`<footer>\`.
- Use one \`<h1>\` and keep heading levels in order. Screen reader users jump between headings.
- A \`<button>\` is focusable, works with Enter and Space, and is announced as a button. A clickable \`<div>\` is none of these.
- Use \`<a href>\` for navigation and \`<button>\` for actions.

## Flexbox: one direction

- \`justify-content\` aligns along the main axis, \`align-items\` along the cross axis.
- \`gap\` spaces items; \`flex-wrap: wrap\` lets them flow onto new lines.
- Great for toolbars, nav bars and centring.

## Grid: two directions

- Define rows and columns, then place items.
- \`fr\` is a share of the free space. \`subgrid\` lets a child reuse its parent's tracks, so cards line up.

~~~css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1rem;
  padding-inline: 1rem; /* logical property: left and right in English */
}
~~~

## Accessible forms

~~~html
<label for="email">Email</label>
<input id="email" type="email" aria-invalid="true" aria-describedby="email-error">
<p id="email-error">Enter an email like name@example.com</p>
~~~

- Every input needs a visible \`<label>\`. A placeholder is not a label.
- Link error text with \`aria-describedby\` and mark the field with \`aria-invalid\`.
- Say what went wrong and how to fix it; colour alone is not enough.

## Common mistakes

- Using \`<div onclick>\` instead of \`<button>\`.
- Skipping heading levels for visual size; use CSS for size.
- Reaching for Grid hacks in Flexbox (or the reverse) instead of choosing by dimension.
- Removing focus outlines without adding a visible replacement.
`,
    },
    explain: {
      prompt: 'In one sentence, why does semantic HTML matter?',
      modelAnswer: 'Semantic elements tell browsers and assistive tech what each part is, so you get keyboard support, accessibility and better SEO without extra code.',
      rubric: ['Says semantic elements describe the meaning or role of content', 'Says this helps browsers, screen readers or search engines understand the page'],
    },
    checkpoints: {
      l1: {
        prompt: 'Why use a `<button>` instead of a `<div>` with a click handler?',
        options: [
          'Buttons load faster than divs',
          'A button is focusable, works with the keyboard and is announced as a button by default',
          'Divs cannot have click handlers in modern browsers',
          'Buttons are styled nicer by default',
        ],
        answerIndex: 1,
        explanation: 'Native buttons bring focus, Enter and Space activation and the button role. A div needs tabindex, key handlers and a role to match that.',
      },
      l2: {
        prompt: 'In a flex container with `flex-direction: row`, which property centres items vertically?',
        options: [
          'justify-content: center',
          'text-align: center',
          'align-items: center',
          'vertical-align: middle',
        ],
        answerIndex: 2,
        explanation: 'With a row, the main axis is horizontal. align-items works on the cross axis, which is vertical here.',
      },
      l3: {
        prompt: 'What does `1fr` mean in `grid-template-columns`?',
        options: [
          'One share of the free space left in the grid container',
          'One fixed rem',
          'One full row',
          'The width of the first item',
        ],
        answerIndex: 0,
        explanation: 'fr distributes leftover space. Columns of 1fr 2fr split the free space one third and two thirds.',
      },
      l4: {
        prompt: 'What is the best way to connect an error message to its input for screen reader users?',
        options: [
          'Turn the input border red',
          'Put the error in the placeholder',
          'Show an alert() popup',
          'Reference the error element\'s id from the input with aria-describedby',
        ],
        answerIndex: 3,
        explanation: 'aria-describedby makes the error text part of the input\'s description, so it is read when the field gets focus. Colour alone is not perceivable.',
      },
      'north-note': {
        prompt: 'When is Grid usually a better fit than Flexbox?',
        options: [
          'When you lay items out in rows and columns at the same time',
          'When items sit in a single row',
          'When you need to centre one item',
          'Never; Flexbox replaced Grid',
        ],
        answerIndex: 0,
        explanation: 'Grid is two-dimensional, so it controls rows and columns together. Flexbox handles one direction at a time.',
      },
      'video-1': {
        prompt: 'Your flex items overflow their container on small screens. Which property lets them move onto a new line?',
        options: [
          'flex-grow: 1',
          'flex-wrap: wrap',
          'align-content: center',
          'order: 1',
        ],
        answerIndex: 1,
        explanation: 'By default flex items stay on one line (nowrap). flex-wrap: wrap lets them flow onto new lines.',
      },
    },
  },

  'modern-css': {
    videos: [
      { key: 'video-1', title: ':has() opens up new possibilities with CSS', url: 'https://www.youtube.com/watch?v=OGJvhpoE8b4', source: 'Kevin Powell', minutes: 12 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Modern CSS',
      minutes: 4,
      body: `CSS gained more in 2023 to 2025 than in the decade before.
Much of what used to need JavaScript now lives in a few lines of CSS.

## Container queries

A component reacts to the size of its container, not the viewport, so the same card works in a sidebar and a wide main column.

~~~css
.card-wrap { container-type: inline-size; }

@container (min-width: 30rem) {
  .card { display: grid; grid-template-columns: 8rem 1fr; }
}
~~~

## :has(), the relational selector

- \`.card:has(img)\` styles cards that contain an image.
- \`form:has(input:invalid)\` styles a form while any field is invalid.
- It selects an element based on what is inside it or after it, which CSS could not do before.

## Cascade layers

- \`@layer reset, base, components, utilities;\` sets the order up front.
- Between layers, the later layer wins, whatever the specificity.
- Normal styles outside any layer beat all layered styles.

## Native nesting

\`.card { & h2 { margin: 0; } &:hover { translate: 0 -2px; } }\` works in browsers now, no preprocessor needed.

## View transitions

- \`document.startViewTransition(() => updateTheDom())\` snapshots the old view, runs your update, then animates between the two.
- For multi-page sites, \`@view-transition { navigation: auto; }\` animates same-origin navigations.

## Scroll-driven animations and colour

- \`animation-timeline: scroll()\` ties a CSS animation to scroll position, with no scroll listeners.
- \`color-mix(in oklch, var(--brand) 70%, white)\` mixes colours; OKLCH gives even, predictable lightness steps.

## Common mistakes

- Forgetting \`container-type\`, so the \`@container\` rule never matches.
- Styling the container itself inside its own container query; a query styles descendants only.
- Expecting specificity to beat layer order.
- Running view transitions without respecting \`prefers-reduced-motion\`.
`,
    },
    explain: {
      prompt: 'In one sentence, how is a container query different from a media query?',
      modelAnswer: 'A media query reacts to the viewport, while a container query reacts to the size of a parent container, so a component adapts wherever it is placed.',
      rubric: ['Says a media query depends on the viewport or screen size', 'Says a container query depends on the size of a containing parent element'],
    },
    checkpoints: {
      l1: {
        prompt: 'What must you set on a parent before `@container (min-width: 30rem)` can match for its children?',
        options: [
          'display: contents',
          'position: relative',
          'container-type: inline-size (or size)',
          'overflow: hidden',
        ],
        answerIndex: 2,
        explanation: 'An element only becomes a size container when you give it a container-type. Without it, there is nothing for the query to measure.',
      },
      l2: {
        prompt: 'What does `form:has(input:invalid)` select?',
        options: [
          'Every invalid input on the page',
          'Forms that contain at least one invalid input',
          'Inputs that are inside a form',
          'Forms that have no inputs',
        ],
        answerIndex: 1,
        explanation: ':has() matches the element before it (the form) when the argument matches something inside it.',
      },
      l3: {
        prompt: 'What does `document.startViewTransition(callback)` do?',
        options: [
          'Captures the old view, runs the callback to change the DOM, then animates from old to new',
          'Reloads the page with a fade',
          'Preloads the next page in the background',
          'Disables animations until the callback finishes',
        ],
        answerIndex: 0,
        explanation: 'The browser snapshots before and after your DOM update and cross-fades by default. You customise it with ::view-transition pseudo-elements.',
      },
      l4: {
        prompt: 'With `@layer reset, base, components;`, a rule in `base` has higher specificity than a conflicting rule in `components`. Which wins?',
        options: [
          'The base rule, because specificity always wins',
          'Whichever appears last in the file',
          'Neither; the browser default applies',
          'The components rule, because later layers beat earlier ones',
        ],
        answerIndex: 3,
        explanation: 'Layer order is checked before specificity. A later layer wins over an earlier one, however specific the earlier selector is.',
      },
      'north-note': {
        prompt: 'How do normal styles outside any layer compare with styles inside a cascade layer?',
        options: [
          'Layered styles always win',
          'Unlayered styles win over all layered styles',
          'They are compared only by specificity',
          'Unlayered styles are ignored once you use layers',
        ],
        answerIndex: 1,
        explanation: 'Unlayered normal declarations sit above every layer. That is why third-party CSS is often put in a low layer.',
      },
      'video-1': {
        prompt: 'What new ability does `:has()` give CSS?',
        options: [
          'Selecting elements by their position in the viewport',
          'Running JavaScript from a stylesheet',
          'Styling an element based on what it contains',
          'Importing CSS from another domain',
        ],
        answerIndex: 2,
        explanation: 'Before :has(), selectors could only look down and forward from a parent. :has() lets a parent or earlier element react to its contents.',
      },
    },
  },

  'js-modern': {
    videos: [
      { key: 'video-1', title: 'The Async Await Episode I Promised', url: 'https://www.youtube.com/watch?v=vn3tm0quoqE', source: 'Fireship', minutes: 12 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Modern JavaScript',
      minutes: 4,
      body: `This node assumes you know variables, loops and functions.
It covers the parts of modern JavaScript you meet in every real codebase.

## Modules

- \`export\` and \`import\` give each file its own scope. No more global variables leaking between scripts.
- Imports are static, so tools can tree-shake unused code. \`import()\` loads a module lazily and returns a promise.
- Top-level \`await\` works inside modules.

## Async, await and cancelling

- An \`async\` function always returns a promise. \`await\` pauses that function, not the whole page.
- \`AbortController\` cancels work. Pass its \`signal\` to \`fetch\`; calling \`abort()\` rejects the fetch with an \`AbortError\`.

~~~js
let controller;

async function search(query) {
  controller?.abort(); // cancel the previous, now stale, request
  controller = new AbortController();
  try {
    const res = await fetch('/api/search?q=' + encodeURIComponent(query), { signal: controller.signal });
    return await res.json();
  } catch (err) {
    if (err.name === 'AbortError') return null;
    throw err;
  }
}
~~~

## Iterators and generators

- Anything with \`[Symbol.iterator]\` works with \`for...of\` and spread.
- A \`function*\` returns an iterator; its body runs only as you call \`next()\`.
- \`async function*\` plus \`for await...of\` is a neat way to walk paginated APIs.

## Data structures and copying

- \`Map\` keeps any key type and insertion order; \`Set\` keeps unique values; \`WeakMap\` lets keys be garbage collected.
- \`structuredClone(value)\` makes a deep copy, including Maps, Dates and cycles. Functions cannot be cloned.

## Temporal

\`Date\` is mutable and counts months from 0. Temporal gives immutable types such as \`Temporal.PlainDate\` and \`Temporal.ZonedDateTime\`, with months from 1 and real time zone support.
Browser support is still rolling out, so check it or use a polyfill.

## Common mistakes

- Forgetting \`await\`, then using a pending promise as if it were data.
- Awaiting inside a loop when the requests could run together with \`Promise.all\`.
- Treating an \`AbortError\` as a real failure and showing an error message.
- Copying nested objects with spread and expecting a deep copy.
`,
    },
    explain: {
      prompt: 'In one sentence, what does `await` do?',
      modelAnswer: 'await pauses the current async function until a promise settles, then gives you its value or throws its error, while the rest of the page keeps running.',
      rubric: ['Says await pauses the async function until a promise settles', 'Says it returns the resolved value or throws the rejection', 'Says other code is not blocked while it waits'],
    },
    checkpoints: {
      l1: {
        prompt: 'What happens to a top-level variable declared in an ES module?',
        options: [
          'It becomes a property of window',
          'It is shared with every other script on the page',
          'It is scoped to that module unless it is exported',
          'It is deleted after the module runs',
        ],
        answerIndex: 2,
        explanation: 'Each module has its own scope. Other modules see a value only if it is exported and they import it.',
      },
      l2: {
        prompt: 'You call `abort()` on the controller whose signal you passed to `fetch`. What happens?',
        options: [
          'The fetch promise rejects with an AbortError',
          'The fetch keeps running but its result is ignored silently',
          'The page reloads',
          'The fetch resolves with an empty body',
        ],
        answerIndex: 0,
        explanation: 'Aborting rejects the pending fetch with a DOMException named AbortError, which you can check for and ignore.',
      },
      l3: {
        prompt: 'What does calling a generator function (`function*`) return?',
        options: [
          'The value of its first yield',
          'A promise',
          'An array of every yielded value',
          'An iterator; the body runs step by step as you call next()',
        ],
        answerIndex: 3,
        explanation: 'Calling a generator does not run its body. It returns an iterator, and each next() runs until the next yield.',
      },
      l4: {
        prompt: 'Which problem with `Date` does Temporal fix?',
        options: [
          'Date cannot store times',
          'Date objects are mutable and months start at 0; Temporal types are immutable with months from 1',
          'Date only works in Node.js',
          'Date cannot be converted to a string',
        ],
        answerIndex: 1,
        explanation: 'Date mutates in place and uses 0-based months, a classic bug source. Temporal values are immutable and readable.',
      },
      'north-note': {
        prompt: 'Which value can `structuredClone` deep-copy?',
        options: [
          'An object containing a function',
          'A DOM element',
          'A Map whose values are Date objects',
          'A class instance with its methods intact',
        ],
        answerIndex: 2,
        explanation: 'structuredClone handles Maps, Sets, Dates and cycles. Functions and DOM nodes throw, and class instances lose their prototype.',
      },
      'video-1': {
        prompt: 'Two independent requests are written as `await a(); await b();`. How can you make them faster?',
        options: [
          'Run them together with `await Promise.all([a(), b()])`',
          'Remove the async keyword',
          'Wrap each in setTimeout',
          'Use a for loop instead',
        ],
        answerIndex: 0,
        explanation: 'Sequential awaits wait for a before starting b. Promise.all starts both at once and waits for both.',
      },
    },
  },

  typescript: {
    videos: [
      { key: 'video-1', title: 'TypeScript - The Basics', url: 'https://www.youtube.com/watch?v=ahCwqrYpIuM', source: 'Fireship', minutes: 12 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: TypeScript for real apps',
      minutes: 4,
      body: `TypeScript checks your code before it runs, then disappears.
That last part matters: types never check data at runtime, so data from outside needs a runtime check too.

## Types that model your app

- \`type\` and \`interface\` both describe object shapes. Interfaces can be merged and extended; types can also describe unions. Pick one style per codebase.
- **Discriminated unions** model "one of these states", each tagged with a literal field.
- **Generics** let a function keep the type of what you pass in: \`function first<T>(items: T[]): T | undefined\`.
- **Utility types**: \`Partial\`, \`Pick\`, \`Omit\`, \`Record\`, \`ReturnType\`.

~~~ts
type Result =
  | { status: 'ok'; data: string }
  | { status: 'error'; message: string };

function show(r: Result) {
  if (r.status === 'ok') return r.data; // narrowed to the ok variant
  return r.message;                     // must be the error variant
}
~~~

## Inference and satisfies

- Let TypeScript infer local variables; annotate function parameters and public return types.
- \`const routes = { home: '/' } satisfies Record<string, string>\` checks the shape but keeps the exact inferred type.

## Zod at the boundary

~~~ts
import { z } from 'zod';

const User = z.object({ id: z.string(), age: z.number().int() });
type User = z.infer<typeof User>;

const parsed = User.safeParse(await res.json());
if (!parsed.success) throw new Error('Bad user payload');
~~~

One schema gives you both the runtime check and the static type, so they cannot drift apart.
Use the same idea for environment variables: parse \`process.env\` once at startup.

## Common mistakes

- Using \`as\` to silence an error; it hides bugs instead of fixing them.
- Reaching for \`any\` when \`unknown\` plus narrowing would do.
- Trusting a TypeScript type for API data without validating it.
- Optional fields everywhere instead of a union of clear states.
`,
    },
    explain: {
      prompt: 'In one sentence, why use Zod when you already have TypeScript?',
      modelAnswer: 'TypeScript types vanish at runtime, so Zod checks real incoming data and also infers the matching type, keeping the check and the type in sync.',
      rubric: ['Says TypeScript types are erased at runtime and do not check real data', 'Says Zod validates data at runtime, such as input from users or APIs', 'Says Zod can derive the TypeScript type from the schema'],
    },
    checkpoints: {
      l1: {
        prompt: 'What does TypeScript do with your type annotations when the code runs?',
        options: [
          'Checks every value against them at runtime',
          'Nothing; they are erased during compilation',
          'Converts them into Zod schemas',
          'Throws if a value has the wrong type',
        ],
        answerIndex: 1,
        explanation: 'Types exist only at compile time. The emitted JavaScript has no annotations and performs no type checks.',
      },
      l2: {
        prompt: 'What does `value satisfies SomeType` do?',
        options: [
          'Casts the value to SomeType without checking',
          'Widens the value to SomeType',
          'Checks the value against SomeType while keeping its narrower inferred type',
          'Validates the value at runtime',
        ],
        answerIndex: 2,
        explanation: 'satisfies reports a compile error if the value does not fit, but unlike an annotation it keeps the precise inferred type.',
      },
      l3: {
        prompt: 'Why validate an API response with Zod even when you have a TypeScript type for it?',
        options: [
          'Zod makes requests faster',
          'TypeScript cannot describe JSON',
          'Zod removes the need for error handling',
          'The type is only a promise at compile time; Zod checks the actual data at runtime',
        ],
        answerIndex: 3,
        explanation: 'A server can return anything. Zod catches the mismatch at the boundary instead of letting bad data crash deeper code.',
      },
      'north-note': {
        prompt: 'In a discriminated union, what lets TypeScript narrow to one variant?',
        options: [
          'Checking a shared literal field such as `status`',
          'Using `as` on the value',
          'Making every field optional',
          'Declaring it with interface instead of type',
        ],
        answerIndex: 0,
        explanation: 'Each variant has a different literal in the same field. Checking that field tells TypeScript exactly which variant you have.',
      },
      'video-1': {
        prompt: 'What is the main benefit of TypeScript\'s static checking?',
        options: [
          'Your code runs faster in the browser',
          'Many mistakes are caught in the editor before the code runs',
          'You no longer need tests',
          'It removes the need for a bundler',
        ],
        answerIndex: 1,
        explanation: 'The compiler flags wrong types, typos in property names and missing cases as you type. It does not speed up runtime.',
      },
    },
  },

  'git-github-flow': {
    videos: [
      { key: 'video-1', title: 'Git It? How to use Git and Github', url: 'https://www.youtube.com/watch?v=HkdAHXoRtos', source: 'Fireship', minutes: 12 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Git, GitHub and team workflow',
      minutes: 4,
      body: `Git is not just a save button.
On a team, your branches, commits and pull requests are how other people understand and trust your change.

## Branches

- A branch is a lightweight pointer to a commit. Creating one is instant.
- \`HEAD\` points at the branch you are on.
- Trunk-based development keeps branches short-lived and merges small changes into \`main\` often.

## Merge or rebase

- **Merge** joins two histories with a merge commit. Nothing is rewritten.
- **Rebase** replays your commits on top of another branch, giving a straight line. It rewrites commit hashes.
- Rule: rebase your own local branch freely; never rebase a branch others have already pulled.

~~~bash
git switch -c feat/search
git add -p                       # stage hunk by hunk, review as you go
git commit -m "feat(search): cancel stale requests"
git fetch origin
git rebase origin/main           # catch up before opening the PR
git push -u origin feat/search
~~~

## Commits and pull requests

- Conventional Commits: \`type(scope): summary\`, with types like \`feat\`, \`fix\`, \`docs\`, \`refactor\`. A \`BREAKING CHANGE:\` footer or \`!\` marks a breaking change.
- A good message explains **why**, not just what. The diff already shows what.
- Keep PRs small and focused. Say what changed, why, how you tested it, and what reviewers should look at.
- Reviewing is a skill: ask questions, suggest, and separate blocking issues from nits.

## Conflicts

Git marks the clash with \`<<<<<<<\`, \`=======\` and \`>>>>>>>\`.
Edit the file to the correct final version, remove the markers, \`git add\` it, then continue the merge or rebase.

## Protection and CI

Branch protection can require passing checks and a review before merging.
GitHub Actions runs your lint and tests on every PR.

## Common mistakes

- One giant commit called "fix" or "changes".
- Force-pushing over a shared branch. If you must, use \`--force-with-lease\`.
- Committing secrets or \`.env\` files.
- Resolving a conflict by keeping one side without reading the other.
`,
    },
    explain: {
      prompt: 'In one sentence, what is the difference between merge and rebase?',
      modelAnswer: 'Merge joins two histories with a merge commit and rewrites nothing, while rebase replays your commits on top of another branch, giving a linear history with new hashes.',
      rubric: ['Says merge combines branches and keeps the history of both', 'Says rebase moves or replays commits on top of another branch', 'Says rebase rewrites commits and gives a linear history'],
    },
    checkpoints: {
      l1: {
        prompt: 'In Git, what is a branch?',
        options: [
          'A full copy of the repository folder',
          'A lightweight, movable pointer to a commit',
          'A backup stored on GitHub',
          'A list of files that changed',
        ],
        answerIndex: 1,
        explanation: 'A branch is just a reference to one commit that moves forward as you commit. That is why creating one is instant.',
      },
      l2: {
        prompt: 'What makes a commit message or PR description most useful to a reviewer?',
        options: [
          'Listing every file that changed',
          'Keeping it to one word',
          'Explaining why the change was made and how it was tested',
          'Copying the ticket title only',
        ],
        answerIndex: 2,
        explanation: 'The diff shows what changed. The description should give the reasoning and context the diff cannot.',
      },
      l3: {
        prompt: 'Under Conventional Commits, which commit type signals a new feature?',
        options: ['fix', 'chore', 'docs', 'feat'],
        answerIndex: 3,
        explanation: 'feat marks a new feature (a minor version bump in semantic versioning). fix marks a bug fix (a patch).',
      },
      'north-note': {
        prompt: 'Why should you avoid rebasing a branch that teammates have already pulled?',
        options: [
          'Rebase rewrites commit hashes, so their copies no longer match and histories diverge',
          'Rebase deletes the branch',
          'Rebase only works on main',
          'Rebase removes all commit messages',
        ],
        answerIndex: 0,
        explanation: 'Rebased commits are new commits. Anyone who built on the old ones now has a conflicting history to untangle.',
      },
      'video-1': {
        prompt: 'What is the difference between `git commit` and `git push`?',
        options: [
          'They do the same thing',
          'commit uploads to GitHub; push saves locally',
          'commit records a snapshot in your local repo; push sends your commits to a remote',
          'push creates a branch; commit deletes one',
        ],
        answerIndex: 2,
        explanation: 'Commits live in your local repository until you push them to a remote such as GitHub.',
      },
    },
  },

  // Frontend Stack

  'tooling-vite': {
    videos: [
      { key: 'video-1', title: 'Vite in 100 Seconds', url: 'https://www.youtube.com/watch?v=KCrXgy8qtjM', source: 'Fireship', minutes: 3 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Modern build tooling',
      minutes: 4,
      body: `You rarely configure a bundler from scratch now, but you need to know what it does for you.
When a build breaks or a bundle is huge, that knowledge is what gets you unstuck.

## What a build tool does

- Turns TypeScript and JSX into plain JavaScript.
- Resolves \`import\` statements, including packages in \`node_modules\`.
- Bundles and minifies for production, and writes source maps so errors point at your original code.

## Why Vite feels fast

- In development, Vite serves your source as native ES modules. The browser asks only for the files it needs, so start-up does not grow with app size.
- Dependencies are pre-bundled once with a fast native bundler, so the dev server starts quickly.
- **HMR** (hot module replacement) swaps just the edited module in the running page, keeping state.
- Production builds use Rollup, with Rolldown replacing it in newer releases.

## Smaller bundles

- **Tree shaking** drops exports nobody imports. It relies on static \`import\` and \`export\`.
- **Code splitting**: \`import('./Chart')\` makes a separate chunk loaded only when needed.
- SWC and esbuild are fast compilers written in Rust and Go; Turbopack (Next.js) is built on similar ideas.

## pnpm and workspaces

- pnpm stores each package version once on disk and links it into projects, saving space and time.
- Its strict \`node_modules\` stops you importing packages you never declared.
- A workspace holds several packages in one repo:

~~~yaml
# pnpm-workspace.yaml
packages:
  - 'packages/*'
~~~

~~~json
{ "dependencies": { "@acme/ui": "workspace:*" } }
~~~

\`workspace:*\` links the local \`@acme/ui\` package instead of downloading one from the registry.

## Common mistakes

- Importing a whole library (\`import _ from 'lodash'\`) when one function would do.
- Shipping without source maps, then debugging minified stack traces.
- Running \`npm install\` inside a pnpm repo and creating a second lockfile.
- Expecting environment variables without the \`VITE_\` prefix to reach client code.
`,
    },
    explain: {
      prompt: 'In one sentence, why does Vite start fast in development?',
      modelAnswer: 'Vite serves your source as native ES modules on demand and pre-bundles only dependencies, so it never bundles the whole app before starting.',
      rubric: ['Says Vite serves source files as native ES modules instead of bundling everything first', 'Says it only transforms files when the browser requests them', 'Says dependencies are pre-bundled once'],
    },
    checkpoints: {
      l1: {
        prompt: 'Why does Vite\'s dev server start quickly even for a large app?',
        options: [
          'It caches the whole app in the cloud',
          'It skips TypeScript entirely',
          'It only supports small apps',
          'It serves source files as native ES modules on demand instead of bundling everything first',
        ],
        answerIndex: 3,
        explanation: 'The browser requests modules as it needs them, and Vite transforms each on request. Only dependencies are pre-bundled, once.',
      },
      l2: {
        prompt: 'What does `"@acme/ui": "workspace:*"` mean in a pnpm package.json?',
        options: [
          'Install the latest @acme/ui from npm',
          'Link the local @acme/ui package from this workspace',
          'Install every version of @acme/ui',
          'Skip installing @acme/ui',
        ],
        answerIndex: 1,
        explanation: 'The workspace protocol always resolves to the package inside the repo, so edits to it are picked up straight away.',
      },
      'north-note': {
        prompt: 'Which kind of import lets a bundler put code in a separate chunk loaded later?',
        options: [
          'A dynamic `import()` call',
          'A static `import` at the top of the file',
          'A `require()` inside a loop',
          'An import with a .ts extension',
        ],
        answerIndex: 0,
        explanation: 'import() returns a promise and marks a split point. The bundler emits a separate chunk fetched only when the call runs.',
      },
      'video-1': {
        prompt: 'What does hot module replacement (HMR) do while you develop?',
        options: [
          'Rebuilds and reloads the whole page on every save',
          'Deploys each save to production',
          'Swaps the edited module into the running app without a full reload, keeping state',
          'Replaces your dependencies with newer versions',
        ],
        answerIndex: 2,
        explanation: 'HMR patches only the changed module, so your form input or open modal survives the edit.',
      },
    },
  },

  'tailwind-shadcn': {
    videos: [
      { key: 'video-1', title: 'Tailwind in 100 Seconds', url: 'https://www.youtube.com/watch?v=mr15Xzb1Ook', source: 'Fireship', minutes: 3 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Tailwind CSS and shadcn/ui',
      minutes: 4,
      body: `Tailwind gives you small utility classes; shadcn/ui gives you ready-made components built on accessible Radix primitives.
Together they are the default way many React teams build UI.

## Tailwind v4 basics

- Utilities like \`flex\`, \`gap-4\`, \`px-4\`, \`rounded-md\` each do one thing. You compose them in markup.
- Configuration moved into CSS. Design tokens live in an \`@theme\` block and turn into utilities.
- Content detection is automatic; you no longer list template paths.

~~~css
@import "tailwindcss";

@theme {
  --color-brand: oklch(0.72 0.15 85);
  --radius-card: 0.75rem;
}
~~~

Now \`bg-brand\`, \`text-brand\` and \`rounded-card\` exist, and the token is also a normal CSS variable.

## Dark mode

- The \`dark:\` variant follows the system setting by default.
- To drive it with a class, define the variant yourself: \`@custom-variant dark (&:where(.dark, .dark *));\`.
- Even better: put colours in CSS variables and swap the variables, so components do not need \`dark:\` everywhere.

## Merging classes

~~~tsx
import { cn } from '@/lib/utils'; // clsx + tailwind-merge

<button className={cn('px-4 py-2 rounded-md bg-brand', isActive && 'ring-2', className)}>
  Save
</button>
~~~

\`tailwind-merge\` resolves conflicts, so a caller passing \`px-6\` overrides \`px-4\` instead of both landing in the class list.

## shadcn/ui and Radix

- shadcn is not an npm dependency you import. Its CLI (\`npx shadcn@latest add dialog\`) copies the component source into your repo, and you own it.
- The components wrap **Radix** primitives, which handle focus trapping, keyboard support and ARIA attributes, unstyled.

## Common mistakes

- Building class names with string concatenation like \`'bg-' + color\`; Tailwind cannot see them, so the classes are never generated.
- Hardcoding colours instead of using tokens.
- Treating shadcn components as untouchable; they are your code now.
- Replacing a Radix primitive with a hand-made div and losing keyboard support.
`,
    },
    explain: {
      prompt: 'In one sentence, how is shadcn/ui different from a normal component library?',
      modelAnswer: 'shadcn/ui copies component source into your project, built on accessible Radix primitives, so you own and edit the code instead of importing a locked package.',
      rubric: ['Says shadcn/ui puts the component source code into your own project', 'Says you can edit those components freely, unlike a package you only import'],
    },
    checkpoints: {
      l1: {
        prompt: 'In Tailwind v4, where do you define a design token such as a brand colour?',
        options: [
          'In an @theme block in your CSS',
          'Only in tailwind.config.js',
          'In package.json',
          'In each component\'s style prop',
        ],
        answerIndex: 0,
        explanation: 'v4 is CSS-first. Variables in @theme become utilities (bg-brand) and stay available as CSS variables.',
      },
      l2: {
        prompt: 'How do you get a shadcn/ui component into your app?',
        options: [
          'Import it from a prebuilt npm package and never change it',
          'Load it from a CDN script tag',
          'Use the CLI to copy its source into your project, then edit it as your own code',
          'Write it yourself from the docs screenshots',
        ],
        answerIndex: 2,
        explanation: 'shadcn is a collection of copyable components, not a dependency. Owning the source is the whole point.',
      },
      l3: {
        prompt: 'What do Radix primitives give you?',
        options: [
          'A full colour theme',
          'Unstyled components with focus management, keyboard support and ARIA handled for you',
          'Server-side rendering',
          'Pre-built page layouts',
        ],
        answerIndex: 1,
        explanation: 'Radix handles the hard accessibility behaviour of dialogs, menus and popovers, and leaves the styling to you.',
      },
      'north-note': {
        prompt: 'Why merge classes with `cn()` (clsx plus tailwind-merge) instead of joining strings?',
        options: [
          'It makes the CSS file smaller',
          'It is required by React',
          'It adds dark mode automatically',
          'It resolves conflicting utilities, so a later `p-4` replaces an earlier `p-2`',
        ],
        answerIndex: 3,
        explanation: 'With plain joining, both p-2 and p-4 end up in the list and CSS order decides. tailwind-merge keeps only the last conflicting one.',
      },
      'video-1': {
        prompt: 'What does "utility-first" mean in Tailwind?',
        options: [
          'Styling by composing many small single-purpose classes in your markup',
          'Writing all CSS in one utility file',
          'Using JavaScript utilities to set styles',
          'Using only inline styles',
        ],
        answerIndex: 0,
        explanation: 'Each class does one job, like padding or a colour. You build the design in markup instead of naming custom classes.',
      },
    },
  },

  'react-19': {
    videos: [
      { key: 'video-1', title: 'React in 100 Seconds', url: 'https://www.youtube.com/watch?v=Tn6-PIqc4UM', source: 'Fireship', minutes: 3 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: React 19 fundamentals',
      minutes: 5,
      body: `React turns state into UI.
You describe what the screen should look like for the current data, and React updates the DOM when that data changes.

## Components and state

- A component is a function that takes props and returns JSX. Keep it pure: same inputs, same output.
- Keep state minimal; compute everything else during render.
- Put shared state in the closest common parent of the components that need it.

## Core hooks

- \`useState\` holds a value that triggers a re-render when set.
- \`useRef\` holds a value that does not trigger a re-render, or a DOM node.
- \`useEffect\` synchronises with something outside React (a subscription, a timer, a non-React widget). It is not for deriving data.
- Call hooks at the top level only, never inside conditions or loops.

## What React 19 added

- **Actions**: async functions run inside a transition. React tracks pending state and errors for you.
- \`<form action={fn}>\` calls your function with the form data; \`useActionState\` and \`useFormStatus\` expose results and pending state.
- \`useOptimistic\` shows the expected result straight away and falls back to the real value when the action ends.
- \`use(promise)\` reads a promise during render and suspends until it resolves; \`use(Context)\` works even inside conditions.
- \`ref\` is a normal prop now, so \`forwardRef\` is rarely needed.

~~~tsx
function LikeButton({ likes, save }: { likes: number; save: (n: number) => Promise<void> }) {
  const [shown, addOptimistic] = useOptimistic(likes, (current, delta: number) => current + delta);
  const [isPending, startTransition] = useTransition();

  return (
    <button disabled={isPending} onClick={() => startTransition(async () => {
      addOptimistic(1);
      await save(likes + 1);
    })}>
      {shown} likes
    </button>
  );
}
~~~

## Suspense and the compiler

- \`<Suspense fallback={...}>\` shows the fallback while something inside is loading.
- The React Compiler memoizes components and values at build time, so most hand-written \`useMemo\` and \`useCallback\` can go.

## Common mistakes

- Copying props into state, then wondering why it goes stale.
- Using \`useEffect\` to compute a value you could compute during render.
- Mutating state objects instead of creating new ones.
- Missing \`key\` props on lists, or using the array index for lists that reorder.
`,
    },
    explain: {
      prompt: 'In one sentence, what does useOptimistic do?',
      modelAnswer: 'useOptimistic shows the expected result immediately while an async action runs, then falls back to the real state when the action finishes or fails.',
      rubric: ['Says it shows the expected result immediately, before the server responds', 'Says the UI returns to the real state once the action finishes or fails'],
    },
    checkpoints: {
      l1: {
        prompt: 'Two sibling components both need the same piece of state. Where should it live?',
        options: [
          'Duplicated in both siblings',
          'In a global variable',
          'In their closest common parent, passed down as props',
          'In localStorage',
        ],
        answerIndex: 2,
        explanation: 'Lifting state to the closest common parent gives one source of truth that both children read from.',
      },
      l2: {
        prompt: 'What does React 19\'s `use()` let you do?',
        options: [
          'Read a promise or context during render, suspending until the promise resolves',
          'Replace useState in every component',
          'Run effects on the server',
          'Define a new custom hook',
        ],
        answerIndex: 0,
        explanation: 'use(promise) integrates with Suspense. Unlike other hooks, use() may be called inside conditions.',
      },
      l3: {
        prompt: 'An action using `useOptimistic` fails and the real state never changes. What does the user see afterwards?',
        options: [
          'The optimistic value stays forever',
          'The value falls back to the real state, so the optimistic change disappears',
          'The page reloads',
          'React throws and unmounts the tree',
        ],
        answerIndex: 1,
        explanation: 'The optimistic value lives only while the action is pending. After that, React shows the state you passed in.',
      },
      l4: {
        prompt: 'What does the React Compiler do?',
        options: [
          'Converts React to Vue',
          'Runs your components on the server',
          'Type-checks your props',
          'Automatically memoizes components and values at build time',
        ],
        answerIndex: 3,
        explanation: 'The compiler adds memoization where it is safe, so manual useMemo, useCallback and memo are mostly unnecessary.',
      },
      'north-note': {
        prompt: 'What is `useEffect` meant for?',
        options: [
          'Synchronising a component with something outside React, like a subscription or timer',
          'Computing a value from props',
          'Handling a button click',
          'Declaring state',
        ],
        answerIndex: 0,
        explanation: 'Effects connect React to external systems. Derived values belong in render, and user events belong in handlers.',
      },
      'video-1': {
        prompt: 'What is JSX?',
        options: [
          'A separate templating language that runs in the browser',
          'A CSS-in-JS library',
          'HTML-like syntax in JavaScript that compiles to function calls creating elements',
          'A JSON format for components',
        ],
        answerIndex: 2,
        explanation: 'A build step turns JSX like <h1>Hi</h1> into JavaScript calls. It is just syntax for describing UI.',
      },
    },
  },

  'react-patterns': {
    videos: [
      { key: 'video-1', title: 'Learn Custom Hooks In 10 Minutes', url: 'https://www.youtube.com/watch?v=6ThXsUwLWvc', source: 'Web Dev Simplified', minutes: 10 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: React patterns and performance',
      minutes: 4,
      body: `Most React performance problems are design problems.
Good structure removes renders and effects before you ever reach for memo.

## Fewer effects

- If a value can be computed from props or state, compute it during render.
- If something happens because the user did something, do it in the event handler.
- Keep effects for syncing with outside systems. Fewer effects means fewer bugs and fewer extra renders.

## Custom hooks

A custom hook is a function starting with \`use\` that calls other hooks. It shares **logic**, not state: every component that calls it gets its own copy.

~~~tsx
function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    const saved = localStorage.getItem(key);
    return saved !== null ? (JSON.parse(saved) as T) : initial;
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue] as const;
}
~~~

## Compound components

\`<Tabs>\`, \`<Tabs.List>\`, \`<Tabs.Panel>\` share state through context provided by the parent.
Callers arrange the pieces freely instead of passing a dozen props.

## Context splitting

Every consumer re-renders when a context value changes.
Split fast-changing values from stable ones, or split state from its setters, so components subscribe only to what they use.

## Error boundaries

- An error boundary catches errors thrown while rendering its children and shows a fallback.
- It does not catch errors in event handlers, async code or the boundary itself.
- Writing one still needs a class component, which is why many teams use \`react-error-boundary\`.

## Forms with react-hook-form and Zod

- \`register\` wires uncontrolled inputs, so typing does not re-render the whole form.
- \`zodResolver(schema)\` validates with the same Zod schema the server uses.

## Memoizing in the compiler era

With the React Compiler on, skip manual \`useMemo\` and \`useCallback\` unless you measure a problem.

## Common mistakes

- Syncing derived state with an effect, causing a render with stale data first.
- Expecting two components using the same custom hook to share state.
- Putting the whole app state in one context.
- Wrapping everything in \`memo\` without measuring.
`,
    },
    explain: {
      prompt: 'In one sentence, what does a custom hook share between components?',
      modelAnswer: 'A custom hook shares stateful logic, not state: each component that calls it gets its own independent state and effects.',
      rubric: ['Says a custom hook shares logic between components', 'Says each component using it gets its own separate state, not shared state'],
    },
    checkpoints: {
      l1: {
        prompt: 'You have `firstName` and `lastName` in state and need `fullName`. What is the best approach?',
        options: [
          'Store fullName in state and update it in a useEffect',
          'Compute fullName during render from the two values',
          'Store it in a ref',
          'Fetch it from the server',
        ],
        answerIndex: 1,
        explanation: 'Derived values should be computed in render. An effect adds an extra render with stale data and more code.',
      },
      l2: {
        prompt: 'Why does react-hook-form stay fast on large forms?',
        options: [
          'It registers uncontrolled inputs, so typing does not re-render the whole form',
          'It skips validation',
          'It runs in a web worker',
          'It caches the form on the server',
        ],
        answerIndex: 0,
        explanation: 'Inputs keep their own value in the DOM and the library reads them when needed, avoiding a render per keystroke.',
      },
      l3: {
        prompt: 'How do compound components such as `<Tabs>` and `<Tabs.Panel>` usually share state?',
        options: [
          'Through global variables',
          'By each child fetching it from an API',
          'Through props passed by the app on every child',
          'The parent provides it through context and the children read it',
        ],
        answerIndex: 3,
        explanation: 'The parent owns the state and exposes it via context, so children work wherever they are placed inside it.',
      },
      'north-note': {
        prompt: 'Which error does a React error boundary NOT catch?',
        options: [
          'An error thrown while rendering a child',
          'An error thrown in a child\'s render because of bad props',
          'An error thrown inside an onClick handler',
          'An error thrown in a grandchild\'s render',
        ],
        answerIndex: 2,
        explanation: 'Boundaries catch render-time errors. Event handler and async errors need try/catch or your own error state.',
      },
      'video-1': {
        prompt: 'Two components call the same `useToggle()` custom hook. Do they share state?',
        options: [
          'Yes, always',
          'Only if they are siblings',
          'Only in development',
          'No, each call gets its own independent state',
        ],
        answerIndex: 3,
        explanation: 'Hooks called inside a custom hook belong to the calling component. To share state, lift it up or use context.',
      },
    },
  },

  'data-fetching': {
    videos: [
      { key: 'video-1', title: 'Learn React Query In 50 Minutes', url: 'https://www.youtube.com/watch?v=r8Dg0KVnfMA', source: 'Web Dev Simplified', minutes: 50 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Data fetching and client state',
      minutes: 4,
      body: `Most "state management" is really caching data that lives on a server.
Treat that server state differently from UI state and most of the complexity goes away.

## Two kinds of state

- **Server state**: posts, users, orders. Someone else owns it, it can change without you, and your copy can go stale.
- **Client state**: an open modal, a selected tab, a filter. Only this browser cares.
- Use TanStack Query for the first and a small store like Zustand (or plain \`useState\`) for the second.

## TanStack Query defaults

- \`staleTime\` is 0, so cached data counts as stale straight away and is refetched on mount, window focus and reconnect.
- Unused data is garbage collected after \`gcTime\`, 5 minutes by default.
- Failed queries retry 3 times with backoff.
- Query keys are arrays like \`['posts', { page }]\`. Same key, same cache entry.

## Mutations and optimistic updates

~~~ts
const qc = useQueryClient();

const like = useMutation({
  mutationFn: (id: string) => api.like(id),
  onMutate: async (id) => {
    await qc.cancelQueries({ queryKey: ['posts'] });
    const previous = qc.getQueryData<Post[]>(['posts']);
    qc.setQueryData<Post[]>(['posts'], (old) =>
      old?.map((p) => (p.id === id ? { ...p, likes: p.likes + 1 } : p)),
    );
    return { previous };
  },
  onError: (_err, _id, ctx) => qc.setQueryData(['posts'], ctx?.previous),
  onSettled: () => qc.invalidateQueries({ queryKey: ['posts'] }),
});
~~~

Cancel, snapshot, update, roll back on error, then refetch to get the truth.

## Zustand for UI state

\`const open = useUiStore((s) => s.open)\` subscribes to one slice, so the component re-renders only when that slice changes.

## Pagination

\`useInfiniteQuery\` with \`getNextPageParam\` powers infinite scroll; \`placeholderData: keepPreviousData\` avoids flashes between pages.

## Common mistakes

- Copying query data into Zustand or \`useState\`, creating two sources of truth.
- Forgetting to invalidate after a mutation, so lists stay stale.
- Raising \`staleTime\` to Infinity everywhere to stop refetches instead of understanding them.
- Selecting the whole Zustand store, re-rendering on every change.
`,
    },
    explain: {
      prompt: 'In one sentence, what is the difference between server state and client state?',
      modelAnswer: 'Server state is data owned remotely that can change without you, so it needs caching and refetching; client state is UI-only data this browser owns.',
      rubric: ['Says server state lives on a server and can change without the client knowing', 'Says server state needs caching, refetching or staleness handling', 'Says client state is local UI state the browser owns'],
    },
    checkpoints: {
      l1: {
        prompt: 'With TanStack Query\'s defaults, how long is fetched data considered fresh?',
        options: [
          '5 minutes',
          'Until the page reloads',
          'It is stale immediately, because staleTime defaults to 0',
          'One hour',
        ],
        answerIndex: 2,
        explanation: 'staleTime is 0 by default, so stale data is refetched on triggers like mount or window focus. 5 minutes is gcTime, a different setting.',
      },
      l2: {
        prompt: 'Which of these is server state?',
        options: [
          'The list of posts returned by your API',
          'Whether the sidebar is open',
          'The text in a search box before submit',
          'The currently selected tab',
        ],
        answerIndex: 0,
        explanation: 'Posts live on the server, can change from elsewhere and need caching. The others exist only in this browser.',
      },
      l3: {
        prompt: 'How do you stop a component re-rendering on every change in a Zustand store?',
        options: [
          'Wrap the store in useMemo',
          'Call the store hook with a selector for just the slice you need',
          'Create a new store per component',
          'Use a ref instead',
        ],
        answerIndex: 1,
        explanation: 'useStore((s) => s.open) re-renders only when open changes. Reading the whole store subscribes to everything.',
      },
      'north-note': {
        prompt: 'Why call `cancelQueries` at the start of an optimistic `onMutate`?',
        options: [
          'To clear the whole cache',
          'To stop the mutation from running',
          'To save bandwidth on slow networks',
          'So an in-flight refetch cannot overwrite the optimistic update with old data',
        ],
        answerIndex: 3,
        explanation: 'A refetch that started before the mutation could finish after it and replace your optimistic value with stale data.',
      },
      'video-1': {
        prompt: 'What does `queryClient.invalidateQueries({ queryKey: [\'todos\'] })` do?',
        options: [
          'Deletes the todos on the server',
          'Marks matching queries stale and refetches the ones currently in use',
          'Stops all future todo requests',
          'Resets the whole app',
        ],
        answerIndex: 1,
        explanation: 'Invalidation tells the cache the data is out of date. Active queries refetch at once; inactive ones refetch when next used.',
      },
    },
  },

  // Production Frontend

  'nextjs-app-router': {
    videos: [],
    note: {
      key: 'north-note',
      title: 'North notes: Next.js App Router',
      minutes: 5,
      body: `The App Router runs most of your React on the server and sends the browser only what has to be interactive.
Getting the server and client split right is most of the skill.

## Routing by folders

- \`app/blog/[slug]/page.tsx\` is the page at \`/blog/:slug\`.
- \`layout.tsx\` wraps its child routes and stays mounted when you move between them.
- \`loading.tsx\` is an automatic Suspense fallback; \`error.tsx\` is an error boundary.
- \`route.ts\` exports \`GET\`, \`POST\` and so on for API endpoints.
- Request interception now lives in \`proxy.ts\` (called \`middleware.ts\` before Next.js 16).

## Server and Client Components

- Components are Server Components by default. They can be \`async\`, read the database directly and ship no JavaScript.
- Add \`'use client'\` at the top of a file when it needs state, effects, event handlers or browser APIs.
- Props passed from server to client must be serializable: no functions, except Server Actions.
- Keep client components small and near the leaves of the tree.

~~~tsx
// app/posts/page.tsx - a Server Component
export default async function Posts() {
  const posts = await db.post.findMany();
  return <ul>{posts.map((p) => <li key={p.id}>{p.title}</li>)}</ul>;
}
~~~

## Server Actions

~~~ts
'use server';
import { revalidatePath } from 'next/cache';

export async function addPost(formData: FormData) {
  const user = await requireUser();          // always check who is calling
  const title = PostTitle.parse(formData.get('title'));
  await db.post.create({ data: { title, authorId: user.id } });
  revalidatePath('/posts');
}
~~~

A Server Action is a public POST endpoint, so authenticate and validate inside it every time.

## Streaming and PPR

- Wrap slow parts in \`<Suspense>\` and the rest of the page is sent first.
- Partial Prerendering serves a static shell instantly and streams the dynamic holes into it.

## Common mistakes

- Putting \`'use client'\` on a page or layout, turning the whole tree into client code.
- Trusting a Server Action because "only my form calls it".
- Fetching your own route handlers from Server Components instead of calling the data layer directly.
- Reading cookies or headers in a layout and accidentally making every page dynamic.
`,
    },
    explain: {
      prompt: 'In one sentence, when does a component need to be a Client Component?',
      modelAnswer: 'When it needs interactivity or browser-only features: state, effects, event handlers or APIs like window. Everything else can stay a Server Component.',
      rubric: ['Says it needs interactivity, such as state, effects or event handlers', 'Says it may need browser-only APIs such as window', 'Says otherwise it can stay a Server Component'],
    },
    checkpoints: {
      l1: {
        prompt: 'In the App Router, what does `layout.tsx` do?',
        options: [
          'Defines the API for a route',
          'Wraps its child routes and stays mounted, keeping its state, as you navigate between them',
          'Handles 404 errors only',
          'Configures the build',
        ],
        answerIndex: 1,
        explanation: 'Layouts are shared UI that does not re-mount on navigation within its segment, so state like an open sidebar persists.',
      },
      l2: {
        prompt: 'Which component must be a Client Component?',
        options: [
          'A product page that reads from the database',
          'A footer with static links',
          'A blog post rendered from Markdown',
          'A dropdown that opens on click and tracks open state',
        ],
        answerIndex: 3,
        explanation: 'State and event handlers run in the browser, so the dropdown needs \'use client\'. The others can render on the server.',
      },
      l3: {
        prompt: 'Why must a Server Action check authentication and validate its input?',
        options: [
          'It is exposed as a public POST endpoint that anyone can call directly',
          'Next.js requires it to compile',
          'It runs in the browser',
          'Validation makes it faster',
        ],
        answerIndex: 0,
        explanation: 'The form is just one caller. Anyone can send a request to the action\'s endpoint with any data.',
      },
      l4: {
        prompt: 'What does Partial Prerendering do?',
        options: [
          'Renders half the page on the client',
          'Prerenders only the first route',
          'Sends a prerendered static shell immediately and streams dynamic parts into Suspense holes',
          'Skips rendering for slow users',
        ],
        answerIndex: 2,
        explanation: 'PPR mixes static and dynamic in one response: the shell is fast like a static page, and the personal parts stream in.',
      },
      l5: {
        prompt: 'A search box filters a list on every keystroke. Server or Client Component?',
        options: [
          'Server, because it shows data',
          'Client, because it needs state and an onChange handler',
          'Either; it makes no difference',
          'Neither; use a route handler',
        ],
        answerIndex: 1,
        explanation: 'The heuristic: if it needs an event handler, it is a client component. The list data can still come from the server.',
      },
      'north-note': {
        prompt: 'Can a Server Component pass an `onClick` function as a prop to a Client Component?',
        options: [
          'Yes, any function works',
          'Only arrow functions',
          'Only if the function is async',
          'No; props crossing the boundary must be serializable, and only Server Actions are allowed as functions',
        ],
        answerIndex: 3,
        explanation: 'Props are serialized to send to the browser. Plain functions cannot be serialized, but Server Actions become references.',
      },
    },
  },

  'caching-rendering': {
    videos: [],
    note: {
      key: 'north-note',
      title: 'North notes: Caching, rendering and the edge',
      minutes: 4,
      body: `Caching decides whether a request does real work or returns a saved answer.
Most "it worked locally" production bugs are a cache returning something you did not expect.

## Cache Components in Next.js 16

- Turn it on with \`cacheComponents: true\` in \`next.config\`.
- Add \`'use cache'\` to a file, component or async function to cache its result.
- The cache key includes the arguments and any values the function closes over.
- \`cookies()\` and \`headers()\` cannot be called inside a cached scope. Read them outside and pass what you need in as arguments.

~~~ts
import { cacheLife, cacheTag } from 'next/cache';

export async function getProduct(id: string) {
  'use cache';
  cacheTag('product-' + id);
  cacheLife('hours');
  return db.product.findUnique({ where: { id } });
}
~~~

## Invalidating

- \`cacheTag\` labels entries so you can expire just those later.
- \`updateTag(tag)\` works only in Server Actions. It expires the entry at once, so the user who just saved sees their own change.
- \`revalidateTag(tag, 'max')\` marks entries stale and refreshes them in the background, serving the old copy meanwhile.
- \`cacheLife\` profiles such as \`'minutes'\`, \`'hours'\` and \`'days'\` set how long entries stay fresh.

~~~ts
'use server';
import { updateTag } from 'next/cache';

export async function saveProduct(id: string, input: ProductInput) {
  await db.product.update({ where: { id }, data: input });
  updateTag('product-' + id);
}
~~~

## ISR and the CDN

Incremental Static Regeneration keeps a page static but rebuilds it after a time or on demand.
A CDN such as Vercel's serves cached responses from an edge near the user, so many requests never reach your function.

## Edge or Node runtime

- **Edge**: starts fast and runs close to users, but supports only a subset of Node APIs.
- **Node**: the full Node.js API and npm ecosystem. The default, and the right pick for most database work.

## Common mistakes

- Caching data that depends on the user without making the user part of the key.
- Calling \`revalidatePath('/')\` for everything instead of tagging precisely.
- Choosing Edge, then importing a package that needs \`fs\` or raw TCP.
- Measuring only on a warm cache and missing the cold-start cost.
`,
    },
    explain: {
      prompt: 'In one sentence, what does `updateTag` do that `revalidateTag` does not?',
      modelAnswer: 'updateTag, called from a Server Action, expires tagged entries immediately so the user sees their own write, while revalidateTag serves stale data as it refreshes.',
      rubric: ['Says updateTag expires the cache immediately within a Server Action', 'Says the user sees their own change right away (read-your-writes)', 'Says revalidateTag can serve stale data while it refreshes'],
    },
    checkpoints: {
      l1: {
        prompt: 'What goes into the cache key of a `\'use cache\'` function?',
        options: [
          'Only the function name',
          'The current time',
          'Its arguments and any values it closes over',
          'The user\'s cookies, automatically',
        ],
        answerIndex: 2,
        explanation: 'Different arguments give different entries. Cookies and headers are not read inside the scope, so pass them in if they matter.',
      },
      l2: {
        prompt: 'What does `cacheTag(\'product-42\')` inside a cached function let you do?',
        options: [
          'Later invalidate only the entries tagged product-42',
          'Make the function run on the edge',
          'Cache the function forever with no way to clear it',
          'Rename the cached route',
        ],
        answerIndex: 0,
        explanation: 'Tags let you expire exactly the entries affected by a change, instead of clearing a whole path or the full cache.',
      },
      l3: {
        prompt: 'When should you choose the Node.js runtime over Edge?',
        options: [
          'When you want the smallest cold start',
          'Never; Edge is always better',
          'Only for static pages',
          'When you need full Node APIs or packages that rely on them, like many database drivers',
        ],
        answerIndex: 3,
        explanation: 'Edge supports only a subset of Node APIs. Node is the safe default for database access and most npm packages.',
      },
      'north-note': {
        prompt: 'A user edits their profile in a Server Action and must see the change on the next render. Which call fits?',
        options: [
          'revalidateTag with a long profile',
          'updateTag for the profile\'s tag',
          'cacheLife(\'days\')',
          'Nothing; caches update themselves',
        ],
        answerIndex: 1,
        explanation: 'updateTag expires the entry immediately, giving read-your-own-writes. revalidateTag may serve the stale copy once.',
      },
    },
  },

  'accessibility-perf': {
    videos: [
      { key: 'video-1', title: 'Introduction to Web Accessibility and W3C Standards', url: 'https://www.youtube.com/watch?v=20SHvU2PKsM', source: 'W3C Web Accessibility Initiative (WAI)', minutes: 5 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Accessibility and Core Web Vitals',
      minutes: 4,
      body: `An app that some people cannot use, or that feels slow on a cheap phone, is a broken app for those users.
Accessibility and performance are both measurable, so measure them.

## WCAG 2.2 essentials

- Everything works with a keyboard alone, in a sensible order, with a visible focus indicator.
- New in 2.2: focus must not be hidden behind sticky headers, pointer targets should be at least 24 by 24 CSS pixels, dragging needs a single-pointer alternative, and logins must not rely on memory puzzles.
- Text contrast of at least 4.5:1 for normal text.
- Announce dynamic updates with a live region:

~~~html
<div aria-live="polite" id="status"></div>
~~~

## Screen reader testing

Use NVDA on Windows or VoiceOver on macOS and iOS.
Navigate by headings, landmarks and form fields, the way real users do.

## Core Web Vitals

| Metric | Measures | Good |
| --- | --- | --- |
| LCP | Loading of the largest element | 2.5 s or less |
| INP | Responsiveness to interactions | 200 ms or less |
| CLS | Visual stability | 0.1 or less |

Google judges these at the 75th percentile of real user visits.

## Fixing them

- **LCP**: give the hero image \`fetchpriority="high"\`, never \`loading="lazy"\`, and serve modern formats.
- **CLS**: set \`width\` and \`height\` on images and reserve space for late content.
- **INP**: break long tasks so the browser can paint between them.

~~~js
async function processAll(items) {
  for (let i = 0; i < items.length; i++) {
    handle(items[i]);
    if (i % 50 === 0) await new Promise((r) => setTimeout(r, 0)); // yield to input
  }
}
~~~

## Common mistakes

- Removing focus outlines for looks.
- Lazy-loading the LCP image.
- Using ARIA to patch a div when a native element exists.
- Trusting a single lab Lighthouse run over field data from real users.
`,
    },
    explain: {
      prompt: 'In one sentence, what does INP measure?',
      modelAnswer: 'INP measures how quickly a page visibly responds to user interactions like clicks and key presses, reported near the worst interaction of a visit.',
      rubric: ['Says INP measures how fast the page responds to user interactions', 'Says interactions include clicks, taps or key presses', 'Says it measures the time until the next visual update'],
    },
    checkpoints: {
      l1: {
        prompt: 'Which WCAG 2.2 criterion sets a minimum size for clickable targets?',
        options: [
          'Focus Visible',
          'Target Size (Minimum), at least 24 by 24 CSS pixels',
          'Non-text Contrast',
          'Reflow',
        ],
        answerIndex: 1,
        explanation: 'Target Size (Minimum), new in 2.2 at level AA, asks for 24 by 24 CSS pixel targets or enough spacing around smaller ones.',
      },
      l2: {
        prompt: 'What are the "good" thresholds for the Core Web Vitals?',
        options: [
          'LCP up to 5 s, INP up to 500 ms, CLS up to 0.5',
          'LCP up to 1 s, INP up to 50 ms, CLS of 0',
          'LCP up to 2.5 s, INP up to 200 ms, CLS up to 0.1',
          'LCP up to 2.5 s, FID up to 100 ms, CLS up to 0.25',
        ],
        answerIndex: 2,
        explanation: 'Good means LCP at most 2.5 s, INP at most 200 ms and CLS at most 0.1 at the 75th percentile. INP replaced FID in 2024.',
      },
      l3: {
        prompt: 'A click handler runs a 400 ms task and INP is poor. What is the best general fix?',
        options: [
          'Add a loading spinner after the task finishes',
          'Move the handler to a CSS animation',
          'Use a bigger server',
          'Break the work into smaller tasks and yield to the main thread so the browser can paint',
        ],
        answerIndex: 3,
        explanation: 'INP includes the time until the next paint. Yielding lets the browser show feedback while the rest of the work continues.',
      },
      'north-note': {
        prompt: 'Why should the hero image that is your LCP element not use `loading="lazy"`?',
        options: [
          'Lazy loading delays fetching the largest element, so LCP gets worse',
          'Lazy loading breaks alt text',
          'Lazy loading is not supported on images',
          'It increases CLS only',
        ],
        answerIndex: 0,
        explanation: 'Lazy images wait for layout before loading. The LCP image should load as early as possible, ideally with fetchpriority=high.',
      },
      'video-1': {
        prompt: 'Who benefits from web accessibility?',
        options: [
          'Only blind users',
          'Only users of screen readers',
          'People with disabilities, and also many others such as older users or people on a phone in bright sunlight',
          'Only government websites',
        ],
        answerIndex: 2,
        explanation: 'Accessibility covers visual, hearing, motor and cognitive needs, and it helps everyone in limiting situations too.',
      },
    },
  },

  // Backend & Data

  'databases-postgres': {
    videos: [
      { key: 'video-1', title: 'PostgreSQL in 100 Seconds', url: 'https://www.youtube.com/watch?v=n2Fluyr3lbc', source: 'Fireship', minutes: 3 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Databases and PostgreSQL',
      minutes: 4,
      body: `A relational database stores facts in tables and keeps them consistent for you.
Postgres adds strong SQL, JSONB, full-text search and extensions like pgvector on top.

## Modelling

- Each table has a primary key. Use foreign keys to link rows, and the database refuses links to rows that do not exist.
- Normalise first: store each fact once. Denormalise later only for a measured reason.
- Constraints (\`NOT NULL\`, \`UNIQUE\`, \`CHECK\`) are cheaper than bugs.

~~~sql
CREATE TABLE projects (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  org_id bigint NOT NULL REFERENCES orgs(id),
  name text NOT NULL,
  settings jsonb NOT NULL DEFAULT '{}'
);

CREATE INDEX projects_org_id_idx ON projects (org_id);

EXPLAIN ANALYZE SELECT * FROM projects WHERE org_id = 42;
~~~

## Queries

- \`INNER JOIN\` keeps only matching rows; \`LEFT JOIN\` keeps every row from the left table.
- \`GROUP BY\` with \`count\`, \`sum\` and \`avg\` answers most reporting questions.

## Indexes

- The default index is a B-tree, good for equality, ranges and sorting.
- A composite index on \`(a, b)\` helps queries filtering on \`a\`, or on \`a\` and \`b\`, but not on \`b\` alone.
- \`EXPLAIN ANALYZE\` shows the real plan: look for sequential scans on big tables.
- Indexes speed reads but slow writes, so add them for real queries.

## Transactions

- \`BEGIN\` ... \`COMMIT\` makes several statements all-or-nothing.
- Postgres defaults to the Read Committed isolation level.

## JSONB

Good for flexible, optional attributes such as settings. A GIN index makes containment queries fast.
Keep core fields you filter, join or constrain in real columns.

## Row-Level Security

RLS policies limit which rows each database role can see, enforced by the database itself.

## Common mistakes

- Forgetting that Postgres does not index foreign key columns automatically.
- Storing everything in JSONB to avoid designing a schema.
- Building SQL by string concatenation instead of parameters.
- Changing a production schema by hand instead of through a migration.
`,
    },
    explain: {
      prompt: 'In one sentence, what does a database index do?',
      modelAnswer: 'An index is a sorted lookup structure that lets the database find matching rows without scanning the whole table, speeding reads at a small cost to writes.',
      rubric: ['Says an index is a data structure that speeds up finding rows', 'Says it avoids scanning the whole table', 'Says it costs extra work on writes or extra storage'],
    },
    checkpoints: {
      l1: {
        prompt: 'What does a foreign key constraint enforce?',
        options: [
          'That the column is unique',
          'That the referenced row in the other table actually exists',
          'That the column is indexed',
          'That the value is never null',
        ],
        answerIndex: 1,
        explanation: 'Foreign keys give referential integrity: you cannot point at a missing row, and deletes follow the rule you set.',
      },
      l2: {
        prompt: 'A table has an index on `(last_name, first_name)`. Which query can use it efficiently?',
        options: [
          'WHERE first_name = \'Asha\'',
          'WHERE lower(first_name) = \'asha\'',
          'WHERE last_name = \'Rao\'',
          'WHERE age > 20',
        ],
        answerIndex: 2,
        explanation: 'A composite B-tree is sorted by the first column first. Queries must filter on that leading column to use it well.',
      },
      l3: {
        prompt: 'When is a JSONB column a good choice?',
        options: [
          'For flexible, optional attributes that vary by row and are rarely joined on',
          'For every column, to avoid migrations',
          'For foreign keys',
          'For a user\'s email that must be unique',
        ],
        answerIndex: 0,
        explanation: 'JSONB suits semi-structured data. Fields you join, constrain or filter on all the time belong in real columns.',
      },
      'north-note': {
        prompt: 'Does Postgres automatically create an index on a foreign key column?',
        options: [
          'Yes, always',
          'Only for bigint columns',
          'Only when the table is large',
          'No; only primary keys and unique constraints get indexes automatically',
        ],
        answerIndex: 3,
        explanation: 'You must add foreign key indexes yourself. Without them, joins and cascading deletes can scan whole tables.',
      },
      'video-1': {
        prompt: 'What does wrapping several statements in a transaction guarantee?',
        options: [
          'They run faster',
          'They either all take effect or none do',
          'They run on separate servers',
          'They skip constraint checks',
        ],
        answerIndex: 1,
        explanation: 'Transactions are atomic. If one statement fails, the earlier ones are rolled back, so data is never half-updated.',
      },
    },
  },

  'prisma-drizzle': {
    videos: [
      { key: 'video-1', title: 'Prisma in 100 Seconds', url: 'https://www.youtube.com/watch?v=rLRIB6AF2Dg', source: 'Fireship', minutes: 3 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Type-safe ORMs',
      minutes: 4,
      body: `A type-safe ORM turns your schema into TypeScript types, so a typo in a column name fails at compile time, not in production.
Prisma and Drizzle get there in different ways.

## Prisma

- You describe models in \`schema.prisma\`.
- \`prisma generate\` builds a typed client from it.
- \`prisma migrate dev\` creates a SQL migration from schema changes and applies it in development; \`prisma migrate deploy\` applies committed migrations in production.
- Queries are objects: \`where\`, \`select\`, \`include\`.

## Drizzle

- You describe tables in TypeScript with helpers like \`pgTable\`.
- Types are inferred straight from that code; there is no generate step for the client.
- The query builder reads like SQL, and \`drizzle-kit\` generates and runs migrations.
- It is small, which helps in serverless and edge functions.

~~~ts
// Prisma
const posts = await prisma.post.findMany({
  where: { published: true },
  include: { author: true },
});

// Drizzle
const rows = await db
  .select()
  .from(posts)
  .where(eq(posts.published, true));
~~~

## Relations and the N+1 problem

Loading 50 posts and then querying each author in a loop sends 51 queries.
Load related data in one go: \`include\` in Prisma, \`with\` in Drizzle's relational queries, or a join.

## Seeds

A seed script fills a fresh database with known data for development and tests.
Make it safe to run twice, for example with upserts.

## Edge compatibility

Edge runtimes cannot open raw TCP connections, so you need an HTTP or WebSocket based driver (such as Neon's or a pooled proxy).
Newer Prisma versions use driver adapters for this; Drizzle supports those drivers directly.

## Common mistakes

- Editing a migration file after it has been applied to a shared database.
- Using \`db push\` against production instead of migrations.
- Querying inside loops and creating N+1 queries.
- Creating a new client on every request in serverless code, exhausting connections.
`,
    },
    explain: {
      prompt: 'In one sentence, what is the N+1 query problem?',
      modelAnswer: 'N+1 is fetching a list with one query and then running one more query per item for related data, instead of loading it all with a join or include.',
      rubric: ['Says N+1 means one query for a list followed by one extra query per item', 'Says this causes many unnecessary database round trips', 'Says the fix is to load related data together, such as with a join or include'],
    },
    checkpoints: {
      l1: {
        prompt: 'You changed `schema.prisma` in development. Which command creates and applies a migration?',
        options: [
          'prisma generate',
          'prisma studio',
          'prisma migrate deploy',
          'prisma migrate dev',
        ],
        answerIndex: 3,
        explanation: 'migrate dev diffs the schema, writes a SQL migration and applies it locally. migrate deploy only applies existing ones in production.',
      },
      l2: {
        prompt: 'Where do you define tables when using Drizzle?',
        options: [
          'In TypeScript files using helpers like pgTable, with types inferred from them',
          'In a .prisma schema file',
          'Only in raw SQL files',
          'In a YAML config',
        ],
        answerIndex: 0,
        explanation: 'Drizzle schemas are plain TypeScript, so types flow straight from the table definitions with no codegen.',
      },
      'north-note': {
        prompt: 'You load 50 posts, then fetch each post\'s author in a loop. How many queries run?',
        options: ['1', '2', '51', '50'],
        answerIndex: 2,
        explanation: 'One for the posts plus one per post: 51. Use include, with or a join to load authors in one round trip.',
      },
      'video-1': {
        prompt: 'What does Prisma generate from your schema?',
        options: [
          'A REST API',
          'A type-safe client whose queries and results match your models',
          'A frontend admin panel only',
          'A Docker image',
        ],
        answerIndex: 1,
        explanation: 'Prisma Client is generated from the schema, so autocomplete and type errors reflect your exact models.',
      },
    },
  },

  'api-design': {
    videos: [
      { key: 'video-1', title: 'RESTful APIs in 100 Seconds // Build an API from Scratch with Node.js Express', url: 'https://www.youtube.com/watch?v=-MTSQjw5DrM', source: 'Fireship', minutes: 11 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: API design',
      minutes: 4,
      body: `An API is a promise to the code that calls it.
Good APIs are predictable: the same shapes, the same errors and safe retries everywhere.

## Pick the style for the caller

- **REST route handlers**: for public APIs, mobile apps, webhooks and anything outside your codebase.
- **Server Actions**: for mutations called from your own Next.js UI. They act like RPC with no client code to write.
- **tRPC**: end-to-end types between a TypeScript client and server. The client imports the router's type, so there is no codegen.

## REST resources

- Nouns for paths, verbs from HTTP: \`GET /projects\`, \`POST /projects\`, \`PATCH /projects/42\`, \`DELETE /projects/42\`.
- Use status codes honestly: 201 created, 400 bad input, 401 not signed in, 403 not allowed, 404 missing, 409 conflict, 429 too many requests.
- GET, PUT and DELETE should be idempotent; POST usually is not.

## Pagination

- Offset (\`?page=3\`) is simple but slows down deep in a table and skips or repeats rows when data changes.
- Cursor (\`?after=abc\`) continues from the last item seen. It stays fast and stable for feeds.

## One error shape

~~~json
{ "error": { "code": "validation_failed", "message": "Title is required", "field": "title" } }
~~~

Clients handle one format everywhere. Never leak stack traces or SQL in it.

## Idempotency keys

The client sends a unique key with a risky POST. The server stores the result under that key and replays it on retry.

~~~ts
const key = req.headers.get('Idempotency-Key');
if (!key) return Response.json({ error: { code: 'missing_key' } }, { status: 400 });

const saved = await db.idempotency.findUnique({ where: { key } });
if (saved) return Response.json(saved.body, { status: saved.status });
// ...do the work, then store { key, status, body } before responding
~~~

## Common mistakes

- Returning 200 with an error message in the body.
- Validating on the client only.
- Letting a network retry create a second payment or order.
- Designing endpoints around screens instead of resources.
`,
    },
    explain: {
      prompt: 'In one sentence, what is an idempotency key for?',
      modelAnswer: 'An idempotency key lets a client safely retry a request: the server recognises the repeated key and returns the first result instead of doing the work twice.',
      rubric: ['Says an idempotency key makes retrying a request safe', 'Says repeating the same key does not repeat the action, such as a double charge', 'Says the server returns the original result for a repeated key'],
    },
    checkpoints: {
      l1: {
        prompt: 'How does a tRPC client get types for the server\'s procedures?',
        options: [
          'It downloads an OpenAPI file at runtime',
          'It imports the TypeScript type of the server router, with no code generation',
          'It guesses them from responses',
          'It reads a GraphQL schema',
        ],
        answerIndex: 1,
        explanation: 'tRPC shares the router\'s type (a type-only import), so input and output types flow to the client at compile time.',
      },
      l2: {
        prompt: 'Why send an idempotency key with a "create payment" POST?',
        options: [
          'To encrypt the request',
          'To make the request faster',
          'To log the user in',
          'So a retry after a timeout returns the original result instead of charging twice',
        ],
        answerIndex: 3,
        explanation: 'The client cannot tell if a timed-out request succeeded. With a key, the server replays the stored result on retry.',
      },
      'north-note': {
        prompt: 'Why is cursor pagination usually better than offset for a busy feed?',
        options: [
          'It continues from the last seen item, so it stays fast and does not skip or repeat items when new ones arrive',
          'It lets users jump to any page number',
          'It needs no index',
          'It returns all rows at once',
        ],
        answerIndex: 0,
        explanation: 'Offsets shift when rows are inserted and get slower as they grow. A cursor uses an indexed position that stays stable.',
      },
      'video-1': {
        prompt: 'In a REST API, which HTTP method conventionally creates a new item in a collection?',
        options: ['GET', 'DELETE', 'POST', 'HEAD'],
        answerIndex: 2,
        explanation: 'POST to a collection URL like /projects creates an item, usually answering 201 Created.',
      },
    },
  },

  'auth-modern': {
    videos: [
      { key: 'video-1', title: 'Session vs Token Authentication in 100 Seconds', url: 'https://www.youtube.com/watch?v=UBUNrFtufWo', source: 'Fireship', minutes: 3 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Modern authentication',
      minutes: 4,
      body: `Authentication answers "who are you?"; authorization answers "what may you do?".
Get both right on the server, and use a well-tested library instead of inventing your own.

## Sessions and JWTs

- **Session**: the server stores a record and gives the browser a random ID in a cookie. Signing out or banning a user deletes the record, effective at once.
- **JWT**: a signed token holding claims. The server verifies the signature without a lookup, but cannot easily revoke it before it expires.
- For a typical web app, a session cookie is simpler and safer. Use JWTs for short-lived, service-to-service tokens.

~~~ts
(await cookies()).set('session', sessionId, {
  httpOnly: true,   // JavaScript cannot read it
  secure: true,     // HTTPS only
  sameSite: 'lax',  // not sent on most cross-site requests
  path: '/',
  maxAge: 60 * 60 * 24 * 30,
});
~~~

## OAuth and OIDC

- OAuth 2.1 lets a user grant your app access through another provider, using the authorization code flow with PKCE.
- OpenID Connect adds an ID token that says who the user is, which is what "Sign in with Google" uses.

## Magic links

Email a one-time, short-lived token. Store only its hash and mark it used on first click.

## Passkeys

- Built on WebAuthn: the device keeps a private key and the server stores only the public key.
- The credential is bound to your domain, so a lookalike phishing site cannot use it.
- Users unlock it with a fingerprint, face or device PIN.

## Libraries and roles

Auth.js, Clerk and Supabase Auth handle the flows, callbacks and sessions.
You still check roles on the server for every protected action, not just by hiding buttons.

## Common mistakes

- Storing tokens in \`localStorage\`, where any XSS can read them.
- Checking permissions only in the UI.
- Long-lived JWTs with no way to revoke them.
- Reusable or long-lived magic link tokens.
`,
    },
    explain: {
      prompt: 'In one sentence, why are passkeys more secure than passwords?',
      modelAnswer: 'Passkeys keep a private key on your device and are bound to the real site, so there is no shared secret to leak or type into a phishing page.',
      rubric: ['Says a passkey uses a private key that stays on the device and is never shared', 'Says there is no shared secret, such as a password, to steal or leak', 'Says it is tied to the real site, which blocks phishing'],
    },
    checkpoints: {
      l1: {
        prompt: 'You add the Google provider to Auth.js. What does the library handle for you?',
        options: [
          'Your app\'s role checks on every route',
          'The OAuth redirect, callback, token exchange and creating the user\'s session',
          'Storing passwords in plain text',
          'Your database schema design',
        ],
        answerIndex: 1,
        explanation: 'Auth.js runs the sign-in flow and session handling. Authorization rules in your app are still your job.',
      },
      l2: {
        prompt: 'Why are passkeys resistant to phishing?',
        options: [
          'They are longer than passwords',
          'They expire every day',
          'They are sent by SMS',
          'The credential is bound to the real site\'s domain, and no shared secret is ever typed or sent',
        ],
        answerIndex: 3,
        explanation: 'The browser only offers a passkey to the origin it was created for, and the private key never leaves the device.',
      },
      l3: {
        prompt: 'What is the main advantage of server-side sessions over long-lived JWTs?',
        options: [
          'You can revoke a session instantly by deleting it on the server',
          'Sessions never need cookies',
          'Sessions need no database',
          'JWTs cannot be signed',
        ],
        answerIndex: 0,
        explanation: 'A stateless JWT stays valid until it expires. A session is checked on each request, so deleting it signs the user out at once.',
      },
      'north-note': {
        prompt: 'Why set the `HttpOnly` flag on a session cookie?',
        options: [
          'It makes the cookie work over HTTP',
          'It compresses the cookie',
          'JavaScript cannot read it, so an XSS bug cannot steal the session',
          'It makes the cookie never expire',
        ],
        answerIndex: 2,
        explanation: 'HttpOnly hides the cookie from document.cookie. Secure restricts it to HTTPS, and SameSite limits cross-site sending.',
      },
      'video-1': {
        prompt: 'With token-based authentication (JWT), how does the server usually verify a request?',
        options: [
          'It looks up the session ID in its database',
          'It checks the token\'s signature and claims, without a session lookup',
          'It asks the user for their password again',
          'It trusts the user ID sent in the URL',
        ],
        answerIndex: 1,
        explanation: 'The token is self-contained and signed. A valid signature proves the server issued it, so no stored session is needed.',
      },
    },
  },

  // AI Layer

  'ai-sdk-llms': {
    videos: [
      { key: 'video-1', title: 'A Complete Guide To Vercel’s AI SDK // The ESSENTIAL Tool For Shipping AI Apps', url: 'https://www.youtube.com/watch?v=mojZpktAiYQ', source: 'Matt Pocock', minutes: 45 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: LLM integration with the AI SDK',
      minutes: 4,
      body: `The AI SDK gives you one TypeScript API for many model providers.
You call a model like any other async function, then stream, structure or extend its output.

## The core calls

- \`generateText\`: send a prompt, get the full text back.
- \`streamText\`: get tokens as they are produced. Pair it with \`useChat\` on the client for a chat UI.
- \`generateObject\`: get JSON that matches a Zod schema. Newer SDK versions prefer \`generateText\` with an \`output\` setting for this, so check the docs for the version you use.
- Switching provider means changing the \`model\` you pass, not rewriting your code.

~~~ts
import { generateObject } from 'ai';
import { z } from 'zod';

const { object } = await generateObject({
  model,
  schema: z.object({
    title: z.string(),
    tags: z.array(z.string()).max(5),
  }),
  prompt: 'Suggest a title and up to five tags for this note: ' + note,
});
// object is typed as { title: string; tags: string[] }
~~~

## Tool calling

- You describe tools with a name, a description, a Zod input schema and an \`execute\` function.
- The model decides when to call a tool and with which arguments. Your code runs \`execute\` and the result goes back to the model.
- Allow several steps so the model can call a tool and then answer with the result.
- Treat tool arguments as untrusted input: validate them and check the user's permissions.

## Running it in production

- Call models from the server (a route handler or Server Action). The API key must never reach the browser.
- You pay per input and output token. Track usage per request and cap \`maxOutputTokens\`.
- Providers rate-limit you, so add your own per-user limits and handle 429 errors with backoff.
- Streaming improves how fast the answer feels, not what it costs.

## Common mistakes

- Putting the provider key in a \`NEXT_PUBLIC_\` variable.
- Parsing free text with regex when a schema would do.
- Letting a tool run any SQL the model writes.
- No limit on conversation length, so cost grows with every message.
`,
    },
    explain: {
      prompt: 'In one sentence, what is tool calling?',
      modelAnswer: 'Tool calling lets a model ask your code to run a described function with arguments it chooses; your app runs it and passes the result back to the model.',
      rubric: ['Says the model chooses to call a function you described, with arguments', 'Says your own code runs the function, not the model', 'Says the result goes back to the model to continue its answer'],
    },
    checkpoints: {
      l1: {
        prompt: 'Why call the model from a route handler or Server Action instead of from the browser?',
        options: [
          'Browsers cannot make HTTP requests',
          'It keeps the provider API key secret and lets you enforce limits',
          'Models only answer server IP addresses',
          'It makes responses longer',
        ],
        answerIndex: 1,
        explanation: 'A key in client code is public. Server calls keep it secret and give you one place for auth, rate limits and cost tracking.',
      },
      l2: {
        prompt: 'What does the Zod schema passed to `generateObject` do?',
        options: [
          'Guides the model to return matching JSON, then validates it and types the result',
          'Stores the result in a database',
          'Encrypts the prompt',
          'Makes the model faster',
        ],
        answerIndex: 0,
        explanation: 'The schema is sent to the model as the required shape, and the SDK validates the response, so you get a typed object.',
      },
      l3: {
        prompt: 'In AI SDK tool calling, who runs the tool\'s `execute` function?',
        options: [
          'The model provider\'s servers',
          'The user\'s browser, always',
          'Nobody; tools are just descriptions',
          'Your application, after the model asks for the tool with arguments',
        ],
        answerIndex: 3,
        explanation: 'The model only produces a request: tool name plus arguments. Your code executes it and returns the result to the model.',
      },
      'north-note': {
        prompt: 'What does streaming a model\'s response improve?',
        options: [
          'The total token cost',
          'The accuracy of the answer',
          'How quickly the user sees the answer start',
          'The provider\'s rate limits',
        ],
        answerIndex: 2,
        explanation: 'Streaming shows tokens as they arrive, cutting perceived wait. The model produces the same tokens, so cost is unchanged.',
      },
      'video-1': {
        prompt: 'What is one main benefit of the AI SDK\'s provider abstraction?',
        options: [
          'You can switch between providers by changing the model, keeping the same code',
          'All models become free',
          'It trains models for you',
          'It removes the need for API keys',
        ],
        answerIndex: 0,
        explanation: 'The SDK gives one interface over many providers, so trying another model is a one-line change.',
      },
    },
  },

  'rag-embeddings': {
    videos: [
      { key: 'video-1', title: 'What is Retrieval-Augmented Generation (RAG)?', url: 'https://www.youtube.com/watch?v=T-D1OfcDW1M', source: 'IBM Technology', minutes: 7 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: RAG, embeddings and vector search',
      minutes: 4,
      body: `A model only knows its training data.
Retrieval-augmented generation (RAG) finds relevant pieces of your own data and puts them in the prompt, so answers are current, specific and citable.

## Embeddings

- An embedding model turns text into a vector, a list of numbers.
- Texts with similar meaning end up close together, even with different words.
- Use the same embedding model for your documents and for the user's question.

## The pipeline

1. **Chunk** documents into pieces of a few hundred tokens, with some overlap so ideas are not cut in half.
2. **Embed** each chunk and store it with its source.
3. **Retrieve** the top few chunks closest to the embedded question.
4. **Generate** an answer from those chunks, and cite them.

## pgvector

~~~sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE chunks (
  id bigserial PRIMARY KEY,
  source text NOT NULL,
  content text NOT NULL,
  embedding vector(1536)
);

CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);

SELECT source, content FROM chunks ORDER BY embedding <=> $1 LIMIT 5;
~~~

- \`<=>\` is cosine distance, \`<->\` is Euclidean (L2) distance and \`<#>\` is negative inner product.
- The vector size must match your embedding model's output.
- HNSW indexes give fast approximate search.

## Better retrieval

- **Hybrid search** combines vector similarity with keyword search, which catches exact names and codes that vectors can miss.
- **Reranking** re-scores the top results with a stronger model before generation.
- Keep metadata (title, URL, date) with each chunk so you can filter and cite.

## Grounding

Tell the model to answer only from the provided sources and to say when they do not contain the answer.
Show the citations so users can check.

## Common mistakes

- Chunks so big they bury the answer, or so small they lose context.
- Mixing embeddings from different models in one table.
- Skipping evaluation: test retrieval on real questions before tuning prompts.
- Letting the model answer from memory when retrieval finds nothing.
`,
    },
    explain: {
      prompt: 'In one sentence, what is retrieval-augmented generation?',
      modelAnswer: 'RAG retrieves the most relevant pieces of your own data for a question and adds them to the prompt, so the model answers from them and can cite sources.',
      rubric: ['Says relevant data is retrieved first, such as by embeddings or search', 'Says that data is added to the prompt for the model', 'Says the answer is grounded in that data, not only in training'],
    },
    checkpoints: {
      l1: {
        prompt: 'In pgvector, which operator orders rows by cosine distance?',
        options: ['<->', '<#>', '<=>', '@>'],
        answerIndex: 2,
        explanation: '<=> is cosine distance, <-> is L2 distance and <#> is negative inner product. @> is JSONB or array containment.',
      },
      l2: {
        prompt: 'What problem does RAG mainly solve?',
        options: [
          'It grounds answers in your current or private data by putting retrieved text into the prompt',
          'It makes the model train faster',
          'It removes the need for prompts',
          'It compresses the model',
        ],
        answerIndex: 0,
        explanation: 'Models lack your private and recent data. RAG fetches relevant text at question time, which also makes citations possible.',
      },
      'north-note': {
        prompt: 'Why must questions be embedded with the same model as the documents?',
        options: [
          'Other models are slower',
          'Different models produce incompatible vector spaces, so distances between them mean nothing',
          'The database would reject the query',
          'It does not matter which model you use',
        ],
        answerIndex: 1,
        explanation: 'Each model maps meaning to its own coordinates. Comparing vectors from two models is like comparing two different maps.',
      },
      'video-1': {
        prompt: 'In a RAG system, what happens before the model generates its answer?',
        options: [
          'The model is retrained on the question',
          'The answer is cached for a week',
          'The user picks the sources by hand',
          'Relevant content is retrieved from a data store and added to the prompt',
        ],
        answerIndex: 3,
        explanation: 'Retrieval comes first: the system finds the most relevant content and the model generates from it.',
      },
    },
  },

  // Ship It

  testing: {
    videos: [
      { key: 'video-1', title: 'Test-Driven Development // Fun TDD Introduction with JavaScript', url: 'https://www.youtube.com/watch?v=Jv2uxzhPFl4', source: 'Fireship', minutes: 12 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Testing with Vitest and Playwright',
      minutes: 4,
      body: `Tests let you change code without fear.
The goal is confidence per minute of effort, not a coverage number.

## Three levels

- **Unit** (Vitest): pure functions and hooks. Fast, many of them.
- **Component** (Testing Library): render a component and use it the way a user would.
- **End-to-end** (Playwright): real browser, real app, the critical flows such as sign-up and checkout. Fewer, slower, most realistic.

## Vitest

- Jest-style API: \`describe\`, \`test\`, \`expect\`, \`vi.fn()\`, \`vi.mock()\`.
- Reuses your Vite config, so TypeScript and aliases just work.
- Watch mode re-runs only the tests affected by your change.

## Testing Library principles

- Query like a user: \`getByRole\`, \`getByLabelText\`, \`getByText\`. Avoid test IDs and CSS selectors where you can.
- \`findBy...\` waits for something to appear; \`queryBy...\` returns null when it is absent.
- Test behaviour, not implementation details like internal state.

~~~tsx
test('shows an error for an empty email', async () => {
  render(<SignupForm />);
  await userEvent.click(screen.getByRole('button', { name: /sign up/i }));
  expect(await screen.findByText(/email is required/i)).toBeTruthy();
});
~~~

## Mocking the network

MSW intercepts requests at the network level and returns fake responses, so your code keeps using real \`fetch\`.

## Playwright

~~~ts
test('new user can sign up', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Email').fill('asha@example.com');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByText('Welcome')).toBeVisible();
});
~~~

- Actions auto-wait for elements to be ready, and \`expect(locator)\` assertions retry until they pass or time out.
- The trace viewer replays a failed run step by step.

## Common mistakes

- Fixed sleeps like \`waitForTimeout(2000)\` instead of web-first assertions; they cause flaky tests.
- Testing internal state instead of what the user sees.
- Mocking so much that the test proves nothing.
- Tests that depend on each other's data or run order.
`,
    },
    explain: {
      prompt: 'In one sentence, what does "test behaviour, not implementation" mean?',
      modelAnswer: 'Tests should use the app the way a user does and check visible results, so they keep passing when you refactor internals without changing behaviour.',
      rubric: ['Says tests should exercise the app as a user would', 'Says tests should check visible outcomes, not internal details', 'Says tests then survive refactors that keep behaviour the same'],
    },
    checkpoints: {
      l1: {
        prompt: 'Why is Vitest easy to add to a Vite project?',
        options: [
          'It needs no assertions',
          'It only runs in the browser',
          'It reuses the Vite config and transforms, with a Jest-like API',
          'It replaces TypeScript',
        ],
        answerIndex: 2,
        explanation: 'Vitest shares Vite\'s pipeline, so TypeScript, JSX and path aliases work with almost no setup.',
      },
      l2: {
        prompt: 'Which query best follows Testing Library\'s guiding principles?',
        options: [
          'container.querySelector(\'.btn-primary\')',
          'getByTestId(\'save-btn\')',
          'The component\'s internal state value',
          'getByRole(\'button\', { name: \'Save\' })',
        ],
        answerIndex: 3,
        explanation: 'Roles and accessible names are how users and assistive tech find things. Tests written this way also check accessibility.',
      },
      l3: {
        prompt: 'Why do Playwright tests rarely need manual waits?',
        options: [
          'Actions auto-wait for elements to be actionable, and web-first assertions retry',
          'Playwright disables animations and network',
          'Tests always run on a fast machine',
          'Playwright skips slow steps',
        ],
        answerIndex: 0,
        explanation: 'A click waits until the element is visible, stable and enabled, and expect(locator) retries, so fixed sleeps are unnecessary.',
      },
      'north-note': {
        prompt: 'What does MSW (Mock Service Worker) do in tests?',
        options: [
          'Speeds up the real API',
          'Intercepts network requests and returns mock responses, so the code still uses real fetch',
          'Replaces React with a mock',
          'Records screenshots',
        ],
        answerIndex: 1,
        explanation: 'MSW mocks at the network boundary, so the data-fetching code under test runs unchanged.',
      },
      'video-1': {
        prompt: 'What is the basic test-driven development loop?',
        options: [
          'Write a failing test, write the simplest code to pass it, then refactor',
          'Write all the code, then write tests at the end',
          'Write tests only for bugs found in production',
          'Write the tests and code at the same time without running them',
        ],
        answerIndex: 0,
        explanation: 'Red, green, refactor: the failing test defines the behaviour, the code satisfies it, and refactoring is safe under the test.',
      },
    },
  },

  observability: {
    videos: [],
    note: {
      key: 'north-note',
      title: 'North notes: Observability and debugging in production',
      minutes: 4,
      body: `In production you cannot attach a debugger.
You only know what your app chose to record, so record the right things before the incident, not after.

## The three signals

- **Logs**: individual events. Best as structured JSON with consistent fields.
- **Metrics**: numbers over time, such as error rate, latency and Web Vitals.
- **Traces**: one request's path through your system, split into timed spans.

## Structured logging

~~~ts
type Level = 'info' | 'warn' | 'error';

function log(level: Level, msg: string, fields: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ level, msg, time: new Date().toISOString(), ...fields }));
}

log('error', 'payment failed', { requestId, userId, orderId, provider: 'stripe' });
~~~

- Add a request ID to every log line so you can follow one request across functions.
- Log IDs, not personal data. Never log passwords, tokens or full card numbers.
- Vercel runtime logs are kept only for a short time, so drain them to a log service if you need history.

## Error tracking with Sentry

- Sentry captures exceptions with a stack trace, the release, the browser and the steps before the error.
- Upload source maps at build time so minified frames map back to your real file and line.
- Tag each error with the release so you can see which deploy introduced it.
- Alert on new or spiking issues, not on every single event.

## Tracing with OpenTelemetry

OpenTelemetry is a vendor-neutral standard for traces and metrics.
A trace shows that a slow page spent 40 ms in your code and 900 ms waiting on one database query.

## Real user monitoring

Lab tests miss real devices and networks. Collect Core Web Vitals from real visits to see what users actually experience.

## A debugging routine

1. Start from the user report: time, page, user.
2. Find the request in logs by time or ID.
3. Open the matching error and its stack trace.
4. Reproduce locally, fix, and add a test.

## Common mistakes

- Plain text logs you cannot filter.
- Logging secrets or personal data.
- Missing source maps, leaving useless minified stack traces.
- Alert fatigue from noisy, unactionable alerts.
`,
    },
    explain: {
      prompt: 'In one sentence, why use structured logs instead of plain text?',
      modelAnswer: 'Structured logs store each event as fields like level and requestId, so you can filter, search and join them across a request instead of grepping free text.',
      rubric: ['Says structured logs record events as fields, such as JSON key-value pairs', 'Says fields make logs easy to filter, search or correlate', 'Says plain text logs are hard to query reliably'],
    },
    checkpoints: {
      l1: {
        prompt: 'Why upload source maps to Sentry?',
        options: [
          'To make the site load faster',
          'To hide your source code',
          'To map minified stack frames back to your original files and lines',
          'To enable dark mode in Sentry',
        ],
        answerIndex: 2,
        explanation: 'Production code is minified. Source maps let Sentry show the real function, file and line where the error happened.',
      },
      l2: {
        prompt: 'Why prefer structured JSON logs when reading Vercel runtime logs?',
        options: [
          'They use less memory',
          'Vercel rejects plain text logs',
          'They are encrypted',
          'You can filter and search by fields such as level or requestId',
        ],
        answerIndex: 3,
        explanation: 'Consistent fields turn logs into queryable data, so finding every line for one request or user takes seconds.',
      },
      'north-note': {
        prompt: 'What does a trace show that a single log line cannot?',
        options: [
          'The path and timing of one request across functions and services',
          'The user\'s password',
          'The source code of the app',
          'The total number of users',
        ],
        answerIndex: 0,
        explanation: 'A trace links timed spans for one request, so you can see which step, such as a slow query, took the time.',
      },
    },
  },

  'deploy-vercel': {
    videos: [
      { key: 'video-1', title: 'GitHub Actions Tutorial - Basic Concepts and CI/CD Pipeline with Docker', url: 'https://www.youtube.com/watch?v=R8_veQiYBjI', source: 'TechWorld with Nana', minutes: 32 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Deployment, edge and CI/CD',
      minutes: 4,
      body: `Modern deployment is a pipeline, not a person copying files to a server.
Every change gets checked and previewed automatically, and production only ever gets what passed.

## Vercel deploys

- Every push to a branch creates a **preview deployment** with its own URL, which reviewers can open from the pull request.
- Merging to the production branch (usually \`main\`) deploys to production.
- Deployments are immutable, so rolling back means pointing production at an earlier one.

## Environment variables

- Set values separately for Production, Preview and Development.
- Variables prefixed \`NEXT_PUBLIC_\` are inlined into the browser bundle at build time. Never put a secret there.
- Changing a variable needs a new deployment to take effect.

## Edge functions, cron and domains

- Edge functions run close to users with fast start-up but a limited API.
- Cron jobs call a route on a schedule, defined in \`vercel.json\`. Protect that route with a secret.
- Custom domains point at Vercel with DNS records (an A record for the apex, a CNAME for subdomains), and HTTPS certificates are issued for you.

## GitHub Actions

~~~yaml
name: CI
on: [pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
~~~

- \`on\` sets the triggering events; jobs run on fresh virtual machines; steps run in order.
- \`npm ci\` installs exactly what the lockfile says and fails if it is out of date.
- Branch protection can require these checks to pass before a merge.

## Common mistakes

- Secrets in \`NEXT_PUBLIC_\` variables or committed \`.env\` files.
- Preview deployments writing to the production database.
- Using \`npm install\` in CI and getting different versions than locally.
- Skipping CI "just this once" on a Friday deploy.
`,
    },
    explain: {
      prompt: 'In one sentence, what is a preview deployment?',
      modelAnswer: 'A preview deployment is a full, separate copy of your app built from a branch or pull request, with its own URL, so changes can be checked before production.',
      rubric: ['Says a preview deployment is a separate deployment of a branch or pull request', 'Says it has its own URL and does not touch production', 'Says it lets you test changes before merging'],
    },
    checkpoints: {
      l1: {
        prompt: 'With Vercel connected to GitHub, what happens when you push a feature branch?',
        options: [
          'It deploys straight to production',
          'Nothing until you merge',
          'Vercel creates a preview deployment with its own URL',
          'Vercel deletes the old production deployment',
        ],
        answerIndex: 2,
        explanation: 'Every branch push gets an isolated preview build. Production only changes when the production branch updates.',
      },
      l2: {
        prompt: 'Why use `npm ci` in a CI workflow instead of `npm install`?',
        options: [
          'It installs exactly what the lockfile specifies and fails if package.json and the lockfile disagree',
          'It updates every package to the latest version',
          'It skips installing dev dependencies always',
          'It runs the tests automatically',
        ],
        answerIndex: 0,
        explanation: 'npm ci gives clean, reproducible installs from the lockfile, so CI tests the same versions you tested locally.',
      },
      'north-note': {
        prompt: 'What is the risk of naming an API secret `NEXT_PUBLIC_API_SECRET`?',
        options: [
          'Next.js will refuse to build',
          'It only works in development',
          'It slows down the site',
          'It is inlined into the client JavaScript, so anyone can read it',
        ],
        answerIndex: 3,
        explanation: 'The NEXT_PUBLIC_ prefix tells Next.js to embed the value in the browser bundle. Secrets must stay server-only.',
      },
      'video-1': {
        prompt: 'In a GitHub Actions workflow file, what does the `on:` key define?',
        options: [
          'The operating system to run on',
          'The events that trigger the workflow, such as push or pull_request',
          'The Node.js version',
          'Who is allowed to see the logs',
        ],
        answerIndex: 1,
        explanation: 'on: lists triggers. The runner OS is set per job with runs-on.',
      },
    },
  },

  'web-security': {
    videos: [
      { key: 'video-1', title: 'Cross-Site Scripting (XSS) Explained', url: 'https://www.youtube.com/watch?v=EoaDgUgS6QA', source: 'PwnFunction', minutes: 8 },
    ],
    note: {
      key: 'north-note',
      title: 'North notes: Web security essentials',
      minutes: 4,
      body: `Most breaches come from a short list of well-known mistakes.
Learn that list and check your code against it, especially code an AI tool wrote for you.

## OWASP Top 10

- **Broken access control** is number one: a user reads or changes data that is not theirs, often by changing an ID in a URL. Check ownership on the server for every request.
- Other big ones: injection, security misconfiguration, cryptographic failures, vulnerable or compromised dependencies, and authentication failures.

## XSS in React

- React escapes values you render in JSX, so \`{comment}\` is safe text.
- Danger zones: \`dangerouslySetInnerHTML\`, \`href\` values from users (a \`javascript:\` URL runs code), and direct DOM APIs like \`innerHTML\`.
- If you must render user HTML, sanitize it first with a library such as DOMPurify.

## CSRF and Server Actions

- CSRF tricks a signed-in browser into sending a request to your site.
- \`SameSite=Lax\` cookies block most cross-site sends.
- Server Actions accept only POST and Next.js compares the \`Origin\` header with the host, but custom route handlers still need their own care.

## Content Security Policy

~~~http
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-RANDOM'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
~~~

- CSP tells the browser which sources may load scripts, styles and frames.
- A nonce, freshly generated per response, lets your own inline scripts run while injected ones are blocked.
- \`frame-ancestors 'none'\` stops other sites framing yours (clickjacking).

## Secrets

- Keep secrets in environment variables or a secret manager, never in the repo.
- If one leaks, rotate it first. Removing it from Git history does not un-leak it.

## Dependencies

Run \`npm audit\` in CI, keep a lockfile, and review new packages before adding them.

## Common mistakes

- Trusting an ID from the client without checking ownership.
- Adding \`'unsafe-inline'\` to \`script-src\`, which defeats most of CSP.
- Rendering Markdown or rich text as HTML without sanitizing.
- Deleting a leaked key from the repo but not rotating it.
`,
    },
    explain: {
      prompt: 'In one sentence, what is cross-site scripting (XSS)?',
      modelAnswer: 'XSS is when an attacker gets their own script to run in other users\' browsers on your site, where it can act as them and read their data.',
      rubric: ['Says an attacker gets their own script to run in another user\'s browser', 'Says it runs on a trusted site, usually via unescaped or injected input', 'Says the script can steal data or act as the user'],
    },
    checkpoints: {
      l1: {
        prompt: 'Which risk is at the top of the OWASP Top 10?',
        options: [
          'Broken access control',
          'Slow page loads',
          'Missing unit tests',
          'Weak CSS specificity',
        ],
        answerIndex: 0,
        explanation: 'Broken access control, users acting outside their permissions such as reading another user\'s record, tops the list.',
      },
      l2: {
        prompt: 'What does a Content Security Policy mainly defend against?',
        options: [
          'SQL injection in the database',
          'Weak passwords',
          'Injected scripts (XSS), by limiting where scripts may load and run',
          'DDoS attacks',
        ],
        answerIndex: 2,
        explanation: 'CSP is a browser-enforced allowlist. Even if an attacker injects a script tag, the browser refuses to run it.',
      },
      'north-note': {
        prompt: 'An API key was pushed to a public GitHub repo. What should you do first?',
        options: [
          'Delete the file and push again',
          'Make the repo private',
          'Rewrite the Git history',
          'Revoke or rotate the key, then clean up the repo',
        ],
        answerIndex: 3,
        explanation: 'Leaked keys are scraped within minutes. Only rotating makes the exposed value useless; cleaning history comes after.',
      },
      'video-1': {
        prompt: 'What makes an XSS attack possible?',
        options: [
          'A slow server',
          'Untrusted input inserted into a page without escaping, so the browser runs it as code',
          'Using HTTPS',
          'Using a CDN',
        ],
        answerIndex: 1,
        explanation: 'When user input becomes HTML or script without escaping or sanitizing, the browser cannot tell it from your own code.',
      },
    },
  },

  'capstone-saas': {
    videos: [],
    note: {
      key: 'north-note',
      title: 'North notes: Shipping a real product',
      minutes: 4,
      body: `The capstone is where everything joins up: auth, database, an AI feature, tests, monitoring and a real domain.
The hard part is not the code. It is choosing a small enough problem and finishing it.

## Scope

- Pick one person you know with one weekly problem.
- Write the core loop in one sentence: "A club secretary marks attendance and members see their streak."
- Your first release is the smallest version that completes that loop end to end. Everything else waits.

## Architecture decisions

Write down each big choice in a few lines, so future you (and recruiters) see the reasoning:

~~~md
## Decision: Postgres with Prisma
Context: relational data (clubs, members, sessions), team knows SQL.
Options: Postgres + Prisma, Firebase, SQLite.
Choice: Postgres + Prisma for joins, migrations and typed queries.
Consequences: need a hosted database; migrations in CI.
~~~

## Launch checklist

- Real domain over HTTPS, production deploy from \`main\`.
- Auth working, with roles checked on the server.
- Error tracking and analytics live before the first user arrives.
- Backups and a way to roll back.
- A feedback channel users can actually find.

## Real users and billing

- Invite testers who are not your friends; they tell you the truth.
- Watch them use it. Where they hesitate is your next task.
- If you charge, use a payment provider like Stripe or Polar and never handle card numbers yourself.

## Post-mortems

When something breaks, write a blameless post-mortem:
- a timeline of what happened,
- the impact on users,
- the root cause and contributing factors,
- concrete action items with owners.

Blameless means looking at systems and processes, not at who made the mistake.

## Common mistakes

- Choosing a giant idea like "a social network for X".
- Polishing features nobody has used yet.
- Launching without monitoring, then guessing why users left.
- Writing a post-mortem with no action items.
`,
    },
    explain: {
      prompt: 'In one sentence, what should the first release of your capstone include?',
      modelAnswer: 'The smallest version that completes one core user loop end to end in production, with auth, monitoring and a real domain, for a real person\'s real problem.',
      rubric: ['Says it should be the smallest version that works end to end', 'Says it should complete one core user loop for a real user', 'Says it should be released to production, not stay local'],
    },
    checkpoints: {
      l1: {
        prompt: 'Which project idea best fits the advice on choosing a capstone?',
        options: [
          'A Twitter clone with every feature',
          'Another todo app',
          'An attendance and streak tracker your college club would use every week',
          'A general-purpose social network',
        ],
        answerIndex: 2,
        explanation: 'A small, sharp tool for real people you know gets real weekly use and honest feedback. Clones and giant ideas rarely do.',
      },
      l2: {
        prompt: 'What makes a post-mortem "blameless"?',
        options: [
          'It focuses on system and process causes, not on punishing individuals',
          'Nobody is allowed to write it',
          'It skips the root cause',
          'It is kept secret from the team',
        ],
        answerIndex: 0,
        explanation: 'People report problems honestly when they will not be blamed, which is how teams find and fix the real causes.',
      },
      'north-note': {
        prompt: 'What is the best scope for the first public release?',
        options: [
          'Every feature you can think of',
          'Only the landing page',
          'A design mockup with no backend',
          'The smallest version that completes one core user loop end to end',
        ],
        answerIndex: 3,
        explanation: 'A complete small loop gets you real users and feedback quickly. A half-built big product gets neither.',
      },
    },
  },
};
