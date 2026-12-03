import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'web-platform',
  choice: [
    {
      key: 'web-platform:p01',
      kind: 'QUIZ',
      prompt:
        'A script tag in the head changes from `<script src="app.js"></script>` to `<script src="app.js" defer></script>`. What changes?',
      options: [
        'The file downloads while the HTML is parsed and runs after parsing finishes',
        'The file is skipped until the user clicks something on the page',
        'The file now runs before the HTML parser reaches the rest of the page',
        'The file runs the moment it finishes downloading, even in the middle of parsing',
      ],
      answer: 0,
      explanation:
        'defer keeps the download parallel but waits to run the script until the document has been parsed.',
    },
    {
      key: 'web-platform:p02',
      kind: 'QUIZ',
      prompt:
        'A banking page must never be kept on the visitor disk by the browser or any cache. Which header value fits best?',
      options: [
        'Cache-Control: no-cache',
        'Cache-Control: max-age=0',
        'Cache-Control: no-store',
        'Cache-Control: private',
      ],
      answer: 2,
      explanation:
        'no-store tells caches not to keep the response at all, while no-cache still stores it and only forces a check before reuse.',
    },
    {
      key: 'web-platform:p03',
      kind: 'QUIZ',
      prompt:
        'You move your site to a new server and update the DNS record, but some users still reach the old server for an hour. What is the most likely reason?',
      options: [
        'Browsers refuse a new IP address until the old server is switched off',
        'Resolvers keep the old answer until its TTL runs out',
        'A TLS certificate can never move to a new IP address',
        'HTTP/2 connections stay on the old address forever',
      ],
      answer: 1,
      explanation:
        'DNS answers are cached for the time given in their TTL, so some users see the old address until it expires.',
    },
    {
      key: 'web-platform:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which part of `https://shop.example.com:443/cart?id=7` is looked up in DNS?',
      options: [
        'The query string `?id=7` at the end',
        'The path `/cart` after the host',
        'The scheme `https` at the start',
        'The host name `shop.example.com`',
      ],
      answer: 3,
      explanation:
        'DNS turns a host name into an IP address, and the host name is the part before the port.',
    },
    {
      key: 'web-platform:p05',
      kind: 'RAPID_FIRE',
      prompt: 'What does the `Content-Type` response header tell the browser?',
      options: [
        'The format of the response body',
        'How long the browser may cache the body',
        'Which server software sent the body',
        'Whether the body is encrypted',
      ],
      answer: 0,
      explanation:
        'Content-Type names the media type, such as text/html or application/json, so the browser knows how to handle the body.',
    },
    {
      key: 'web-platform:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which transport does HTTP/3 run on?',
      options: [
        'A faster version of TCP itself',
        'QUIC, which runs over UDP',
        'Plain FTP connections',
        'WebSocket frames over TCP',
      ],
      answer: 1,
      explanation: 'HTTP/3 replaced TCP with QUIC, which is built on UDP.',
    },
  ],
};
