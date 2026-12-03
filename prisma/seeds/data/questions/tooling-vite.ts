import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'tooling-vite',
  choice: [
    {
      key: 'tooling-vite:q01',
      kind: 'QUIZ',
      prompt:
        'A large project starts almost instantly with the Vite dev server, while the same project took a minute with an older bundler. What is the main reason?',
      options: [
        'Vite bundles the whole app in memory with webpack on every start',
        'Vite serves source as native ES modules and pre-bundles dependencies',
        'Vite caches the full production bundle and reuses it for dev',
        'Vite compiles the entire app to WebAssembly before the first request',
      ],
      answer: 1,
      explanation:
        'In dev, Vite lets the browser load modules on demand instead of bundling the whole app up front.',
    },
    {
      key: 'tooling-vite:q02',
      kind: 'QUIZ',
      prompt:
        "Your production bundle contains all of lodash because of `import _ from 'lodash'`. Which change lets tree shaking drop the unused parts?",
      options: [
        "Call `require('lodash')` inside each function that needs it",
        'Turn on a minify flag and change nothing else',
        'Use a dynamic key such as `_[name]` for each call',
        'Use named imports from an ES module build like `lodash-es`',
      ],
      answer: 3,
      explanation:
        'Tree shaking relies on static ES module imports and exports, which the bundler can analyse and prune.',
    },
    {
      key: 'tooling-vite:q03',
      kind: 'QUIZ',
      prompt:
        'In a pnpm workspace, `apps/web` needs the local package `@acme/ui` from `packages/ui`. How should `web` declare it?',
      options: [
        '`"@acme/ui": "workspace:*"` in its package.json',
        '`"@acme/ui": "latest"` from the public registry',
        'Copy the `dist` folder of `ui` into `web` by hand',
        'Add a manual symlink inside `node_modules`',
      ],
      answer: 0,
      explanation:
        'The `workspace:` protocol makes pnpm link the local package so edits are picked up directly.',
    },
    {
      key: 'tooling-vite:q04',
      kind: 'QUIZ',
      prompt:
        'A production error shows the stack frame `app.min.js:1:48213`. What lets you map it back to your real source file and line?',
      options: [
        'Turn minification off permanently for all builds',
        'Run the app with hot module replacement instead',
        'Generate source maps and load them in your error tool',
        'Enable tree shaking and dead code removal in the build',
      ],
      answer: 2,
      explanation:
        'Source maps record how minified positions correspond to the original source code.',
    },
    {
      key: 'tooling-vite:q05',
      kind: 'QUIZ',
      prompt:
        'A heavy charting library is used on one rarely visited page but ships in the first bundle. What is the best fix?',
      options: [
        'Move it to `devDependencies` so production builds leave it out',
        'Load it with a dynamic `import()` on that route as its own chunk',
        'Paste the minified library code inline into the HTML page head',
        'Rename the import to `chart.ignore.js` so the bundler skips it',
      ],
      answer: 1,
      explanation:
        'A dynamic `import()` creates a separate chunk that downloads only when that page needs it.',
    },
    {
      key: 'tooling-vite:q06',
      kind: 'QUIZ',
      prompt:
        'You edit a component and the browser updates just that part, keeping the rest of the page state. What is hot module replacement doing?',
      options: [
        'Swapping only the changed module inside the running page',
        'Restarting the Node server and reloading the whole browser page',
        'Rebuilding the full production bundle on each save',
        'Polling the disk and refreshing every few seconds',
      ],
      answer: 0,
      explanation:
        'HMR sends the updated module to the browser and replaces it in place without a full reload.',
    },
    {
      key: 'tooling-vite:q07',
      kind: 'RAPID_FIRE',
      prompt: 'What does tree shaking remove from a bundle?',
      options: [
        'Duplicate packages on your disk',
        'Comments in your source files',
        'Unused exports from ES modules',
        'Unreferenced image files',
      ],
      answer: 2,
      explanation: 'Tree shaking drops exports that nothing imports, so the code never ships.',
    },
    {
      key: 'tooling-vite:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which file tells pnpm which folders are workspace packages?',
      options: [
        '`pnpm-workspace.yaml`',
        '`pnpm-lock.yaml`',
        '`turbo.workspace.json`',
        '`.pnpmfile.cjs`',
      ],
      answer: 0,
      explanation: '`pnpm-workspace.yaml` lists the package globs that make up the workspace.',
    },
    {
      key: 'tooling-vite:q09',
      kind: 'RAPID_FIRE',
      prompt: 'What is the main benefit of code splitting?',
      options: [
        'Smaller source files in your repository on disk',
        'Faster git clones and checkouts for new teammates',
        'Fewer npm dependencies to install in the project',
        'Less JavaScript downloaded on first page load',
      ],
      answer: 3,
      explanation: 'Splitting lets the browser fetch only the code the current page needs.',
    },
    {
      key: 'tooling-vite:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which command creates the production build in a Vite project?',
      options: ['`vite dev`', '`vite build`', '`vite lint`', '`vite start`'],
      answer: 1,
      explanation: '`vite build` bundles and optimises the app into the output folder.',
    },
    {
      key: 'tooling-vite:q11',
      kind: 'RAPID_FIRE',
      prompt: 'How does pnpm save disk space across many projects?',
      options: [
        'It compresses each node_modules folder on disk',
        'It skips installing every dev dependency',
        'It installs every package globally with npm',
        'It links files from a shared global store',
      ],
      answer: 3,
      explanation:
        'pnpm keeps one copy of each package version in a global store and links it into projects.',
    },
    {
      key: 'tooling-vite:q12',
      kind: 'RAPID_FIRE',
      prompt: 'By default, which prefix makes an env variable visible to browser code in Vite?',
      options: ['`PUBLIC_`', '`NEXT_PUBLIC_`', '`VITE_`', '`REACT_APP_`'],
      answer: 2,
      explanation:
        'Vite only exposes variables starting with `VITE_` to client code, to avoid leaking secrets.',
    },
  ],
  reasoning: [
    {
      key: 'tooling-vite:r01',
      prompt:
        'A teammate asks: "Browsers can load ES modules now, so why does Vite still bundle for production?" Explain in your own words what a production build does that the dev server skips, and what problem it solves for users.',
      rubric: [
        'Explains that many separate module requests are slow over a network, so production joins them into fewer files.',
        'Mentions minification, tree shaking or code splitting as work done at build time.',
        'Contrasts this with dev, where on-demand modules and fast refresh matter more than file size.',
        'Connects the choice to user-facing results such as faster load and less JavaScript downloaded.',
      ],
    },
    {
      key: 'tooling-vite:r02',
      prompt:
        'In your pnpm monorepo, you edit the shared `ui` package but the running `app` does not update, and later you see an error about two copies of React. Describe how you would find out what is wrong and how you would set the workspace up so both problems go away.',
      rubric: [
        'Checks that `app` depends on `ui` through the workspace protocol so it is linked, not a copied or published version.',
        'Looks at how `ui` is resolved, such as its entry or exports pointing at source or a stale build.',
        'Identifies duplicate React as a dependency problem and uses a peer dependency or a single hoisted version.',
        'Verifies the fix, for example with `pnpm why react` or by editing `ui` and watching hot updates arrive.',
      ],
    },
  ],
};
