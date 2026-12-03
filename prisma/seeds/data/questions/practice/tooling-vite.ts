import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'tooling-vite',
  choice: [
    {
      key: 'tooling-vite:p01',
      kind: 'QUIZ',
      prompt:
        'Your Vite app on `localhost:5173` calls an API on `localhost:3000` and the browser reports a CORS error in development. Which Vite feature avoids it?',
      options: [
        '`build.minify`, which shortens the headers of API responses',
        '`resolve.alias`, which rewrites the API host name',
        '`server.proxy`, which forwards `/api` calls from the dev server',
        '`base`, which sets the allowed CORS origin for the dev server',
      ],
      answer: 2,
      explanation:
        'The dev server proxy sends the request from the same origin as the page, so the browser sees no cross origin call.',
    },
    {
      key: 'tooling-vite:p02',
      kind: 'QUIZ',
      prompt:
        'A build gives `index-3fa9.js` and `vendor-b21c.js`. Why is it useful to put library code in its own chunk?',
      options: [
        'Library code rarely changes, so browsers can keep the cached file',
        'It makes the production server start up a lot faster',
        'It removes the unused exports from every library you import',
        'It lets very old browsers that lack module support run the modules',
      ],
      answer: 0,
      explanation:
        'A separate vendor file keeps the same hash while your own code changes, so users do not download it again.',
    },
    {
      key: 'tooling-vite:p03',
      kind: 'QUIZ',
      prompt: 'In a pnpm workspace you run `pnpm --filter web build`. What does `--filter web` do?',
      options: [
        'Hides every log line that mentions `web`',
        'Leaves the `web` package out of the install',
        'Builds every package except `web`',
        'Runs the build only for the package named `web`',
      ],
      answer: 3,
      explanation: 'The filter selects which workspace packages a command runs in.',
    },
    {
      key: 'tooling-vite:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which command serves the built `dist` folder locally so you can check it?',
      options: ['`vite build --watch`', '`vite preview`', '`vite check`', '`vite deploy`'],
      answer: 1,
      explanation: 'vite preview starts a local static server for the production build output.',
    },
    {
      key: 'tooling-vite:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which file records the exact installed versions in a pnpm project?',
      options: ['`package.json`', '`pnpm-workspace.yaml`', '`pnpm-lock.yaml`', '`tsconfig.json`'],
      answer: 2,
      explanation: 'The lockfile pins every resolved version so installs are repeatable.',
    },
    {
      key: 'tooling-vite:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What does a minifier do to your code?',
      options: [
        'Splits it into one separate file for each route',
        'Drops the exports that nothing in the app imports',
        'Maps it back to the original source for debugging',
        'Shortens it by removing spaces and shrinking names',
      ],
      answer: 3,
      explanation: 'Minifying makes files smaller without changing what the code does.',
    },
  ],
};
