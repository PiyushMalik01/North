import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'web-platform',
  choice: [
    {
      key: 'web-platform:q01',
      kind: 'QUIZ',
      prompt:
        'A page has `<link rel="stylesheet" href="a.css">` and a plain `<script src="b.js"></script>` in the head. What does the browser do?',
      options: [
        'It paints the page at once and applies the CSS and script whenever they finish downloading in the background',
        'It fetches both, pauses parsing at the script until it has run, and holds first paint until the CSS is ready',
        'It treats only the CSS as blocking and always runs the script after the whole page has fully loaded and rendered',
        'It fetches both files one at a time after the first paint so that neither one delays the page load',
      ],
      answer: 1,
      explanation:
        'A script without async or defer blocks the parser, and CSS blocks rendering, so both delay first paint.',
    },
    {
      key: 'web-platform:q02',
      kind: 'QUIZ',
      prompt:
        'A file named `app.4f9a1c.js` is served with `Cache-Control: max-age=31536000, immutable`. Why is that safe?',
      options: [
        'Browsers still ask the server on every load, so the year-long value never applies',
        'The word immutable tells the CDN to delete the file after a year and fetch a fresh copy',
        'The hash makes the browser compress the file, so stale copies are small enough to ignore',
        'The hash changes with the content, so a new release is a new URL that was never cached',
      ],
      answer: 3,
      explanation:
        'Content-hashed URLs never change meaning, so they can be cached for a very long time while a deploy simply links to a new name.',
    },
    {
      key: 'web-platform:q03',
      kind: 'QUIZ',
      prompt:
        'Your JS bundles have hashed names, but users keep seeing an old page after a deploy. Which header suits `index.html`?',
      options: [
        'Cache-Control: no-cache, so the browser revalidates with an ETag each visit',
        'Cache-Control: max-age=31536000, immutable, the same as the bundles',
        'Cache-Control: public, max-age=86400, so the CDN keeps it for a day',
        'Expires set one year ahead, so repeat visits are as fast as the browser can make them',
      ],
      answer: 0,
      explanation:
        'HTML is the entry point to the hashed files, so it must be revalidated cheaply (no-cache still allows a 304) to point at the new bundles.',
    },
    {
      key: 'web-platform:q04',
      kind: 'QUIZ',
      prompt:
        'A user opens `https://shop.example/` for the first time over HTTP/2. In what order do these steps happen?',
      options: [
        'TLS handshake, DNS lookup, TCP connection, HTTP request',
        'DNS lookup, HTTP request, TCP connection, TLS handshake',
        'DNS lookup, TCP connection, TLS handshake, HTTP request',
        'TCP connection, DNS lookup, HTTP request, TLS handshake',
      ],
      answer: 2,
      explanation:
        'The name must be resolved first, then a connection opened, then encrypted, and only then can the request be sent.',
    },
    {
      key: 'web-platform:q05',
      kind: 'QUIZ',
      prompt: 'A response has `Age: 340` and a CDN header saying HIT. What does it tell you?',
      options: [
        'The origin server took 340 milliseconds to build and send the response to the edge',
        'An edge node served a stored copy, 340 seconds old, without asking the origin',
        'The browser reused its own local copy for the past 340 seconds without a request',
        'The TLS session with the edge node has been open and reused for 340 seconds',
      ],
      answer: 1,
      explanation:
        'Age reports how long a shared cache has held the response, and a HIT means the origin was not contacted.',
    },
    {
      key: 'web-platform:q06',
      kind: 'QUIZ',
      prompt:
        'Users in Sydney find a site slow because its only server is in Virginia. Most bytes are images, CSS and JS. What is the best first move?',
      options: [
        'Open more parallel connections from each browser to the Virginia origin server at once',
        'Give the origin server more CPU cores and memory so each request is processed faster',
        'Minify the HTML and inline the CSS so that the TLS handshake takes fewer round trips',
        'Serve the static files from a CDN so nearby edge nodes answer instead of the origin',
      ],
      answer: 3,
      explanation:
        'Static files can be cached at the edge, which removes the long round trip to the origin that dominates latency for distant users.',
    },
    {
      key: 'web-platform:q07',
      kind: 'RAPID_FIRE',
      prompt: 'A CDN edge node sits closest to which party?',
      options: ['The origin server', 'The database', 'The end user', 'The DNS root servers'],
      answer: 2,
      explanation: 'Edge nodes are spread near users so content travels a shorter distance.',
    },
    {
      key: 'web-platform:q08',
      kind: 'RAPID_FIRE',
      prompt: 'What does `Cache-Control: stale-while-revalidate=60` do?',
      options: [
        'Serves a stale copy for up to 60 seconds while refreshing in the background',
        'Deletes the cached copy after exactly 60 seconds and refetches on demand',
        'Refetches the file from the origin every 60 seconds no matter what',
        'Holds every response for 60 seconds before it is sent to the client',
      ],
      answer: 0,
      explanation:
        'The user gets an instant response from cache while a fresh copy is fetched for next time.',
    },
    {
      key: 'web-platform:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which status code tells the browser to reuse its cached copy?',
      options: ['200 OK', '204 No Content', '301 Moved Permanently', '304 Not Modified'],
      answer: 3,
      explanation: 'After revalidation, 304 means the cached copy is still current.',
    },
    {
      key: 'web-platform:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which assets usually block the critical rendering path?',
      options: [
        'Render-blocking CSS and synchronous JS',
        'JSON API responses fetched after load',
        'Images far below the fold with lazy loading',
        'Fonts loaded with font-display: swap',
      ],
      answer: 0,
      explanation:
        'The browser cannot paint until the CSSOM is built, and synchronous scripts halt the parser.',
    },
    {
      key: 'web-platform:q11',
      kind: 'RAPID_FIRE',
      prompt: 'What lets HTTP/2 send many requests and responses at once over one connection?',
      options: [
        'Sequential keep-alive',
        'Chunked transfer encoding',
        'Multiplexing of streams',
        'Cookie bundling',
      ],
      answer: 2,
      explanation:
        'HTTP/2 interleaves many streams on a single connection, avoiding the one-at-a-time limit of HTTP/1.1.',
    },
    {
      key: 'web-platform:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which style change forces the browser to redo layout, not just repaint?',
      options: [
        'Changing `color`',
        'Changing `width`',
        'Changing `background-color`',
        'Changing `outline-color`',
      ],
      answer: 1,
      explanation:
        'Size changes can move other boxes, so layout must run again, while colors only need paint.',
    },
  ],
  reasoning: [
    {
      key: 'web-platform:r01',
      prompt:
        'A page jumps around while images load, and a reader loses their place. Explain what causes this, how you would fix it, and why your fix works.',
      rubric: [
        'Names layout shift: the browser lays out text before image sizes are known, then reflows when images arrive',
        'Fix reserves space up front with width and height attributes or CSS aspect-ratio',
        'Explains that the browser can compute the box before download, so nothing moves later',
        'Applies the same idea to late content such as ads, embeds or web fonts',
      ],
    },
    {
      key: 'web-platform:r02',
      prompt:
        'After a deploy, some users still see the old site for hours while others see the new one. Walk through where stale copies can live between server and screen, and how you would set headers so it does not happen.',
      rubric: [
        'Lists layers: browser cache, CDN or edge, possibly a proxy',
        'Says HTML should be revalidated (no-cache or a short max-age) because it points to other files',
        'Says hashed asset files can have a long max-age with immutable',
        'Explains that a new filename acts as a new URL and bypasses old caches',
        'Optionally mentions purging the CDN or ETag revalidation',
      ],
    },
  ],
};
