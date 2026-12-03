import type { SkillQuestionSet } from './types';

export const questions: SkillQuestionSet = {
  skill: 'tailwind-shadcn',
  choice: [
    {
      key: 'tailwind-shadcn:q01',
      kind: 'QUIZ',
      prompt:
        "With `cn` built on tailwind-merge, what does `cn('px-4', isLarge && 'px-8')` return when `isLarge` is true?",
      options: ['`px-4 px-8`', '`px-8`', '`px-4`', '`px-12`'],
      answer: 1,
      explanation:
        'tailwind-merge removes the earlier conflicting utility so the later `px-8` wins.',
    },
    {
      key: 'tailwind-shadcn:q02',
      kind: 'QUIZ',
      prompt:
        'You are on Tailwind v4 and want a reusable brand colour so `bg-brand` works everywhere. What is the right approach?',
      options: [
        'Write the hex value in a `style` prop on every component',
        'Install a plugin that rewrites class names for you',
        'Add a runtime script that injects a `<style>` tag per page',
        'Declare `--color-brand` in an `@theme` block in your CSS',
      ],
      answer: 3,
      explanation:
        'Variables defined in `@theme` become design tokens and generate the matching utility classes.',
    },
    {
      key: 'tailwind-shadcn:q03',
      kind: 'QUIZ',
      prompt: 'How does the shadcn CLI deliver a component such as `Button` to your project?',
      options: [
        'It copies the source into your repo so you can edit it',
        'It installs a sealed npm package that updates itself',
        'It loads the component from a public CDN at runtime',
        'It adds a link to the Radix website docs in your layout',
      ],
      answer: 0,
      explanation:
        'shadcn is not a dependency: components are copied into your codebase and become your code.',
    },
    {
      key: 'tailwind-shadcn:q04',
      kind: 'QUIZ',
      prompt:
        'You use the class-based dark mode strategy. What makes a theme toggle button switch the whole UI?',
      options: [
        'Rewrite every component with its own separate dark class names',
        'Use JavaScript to swap each hex value on each element',
        'Set a `dark` class on the root element your variants key on',
        'Reload the page with a different `<link>` stylesheet file',
      ],
      answer: 2,
      explanation:
        'One class on the root flips the CSS variables and `dark:` variants for the entire page at once.',
    },
    {
      key: 'tailwind-shadcn:q05',
      kind: 'QUIZ',
      prompt: 'What does `<div class="hidden md:flex">` do?',
      options: [
        'It is hidden at medium widths and shown as flex below them',
        'It is hidden by default, then flex from `md` and up',
        'It is hidden only at the exact `md` width and flex otherwise',
        'It is flex on phones and hidden on every larger screen',
      ],
      answer: 1,
      explanation:
        'Tailwind is mobile-first: unprefixed utilities apply everywhere and `md:` applies from that width upward.',
    },
    {
      key: 'tailwind-shadcn:q06',
      kind: 'QUIZ',
      prompt:
        'shadcn `Dialog` is built on a Radix primitive. What does Radix give you that plain styled divs do not?',
      options: [
        'Focus trapping, ARIA roles and key handling, unstyled',
        'A built-in set of Tailwind classes for every dialog part',
        'A full replacement for writing CSS or Tailwind at all',
        'Server rendering of the dialog markup on every request',
      ],
      answer: 0,
      explanation:
        'Radix supplies accessible behaviour and leaves the look entirely to you and Tailwind.',
    },
    {
      key: 'tailwind-shadcn:q07',
      kind: 'RAPID_FIRE',
      prompt: 'What kind of tool is Tailwind CSS?',
      options: [
        'A React component library',
        'A CSS-in-JS runtime',
        'A utility-first CSS framework',
        'A JavaScript animation library',
      ],
      answer: 2,
      explanation: 'Tailwind gives you small single-purpose utility classes to compose in markup.',
    },
    {
      key: 'tailwind-shadcn:q08',
      kind: 'RAPID_FIRE',
      prompt: 'Which variant prefix applies a style only on hover?',
      options: ['`hover:`', '`on:`', '`over:`', '`mouse:`'],
      answer: 0,
      explanation: 'Variants like `hover:` and `focus:` are prefixes written before the utility.',
    },
    {
      key: 'tailwind-shadcn:q09',
      kind: 'RAPID_FIRE',
      prompt: 'Which command adds the shadcn `button` component?',
      options: [
        '`npm install shadcn-button@latest`',
        '`npx tailwindcss add button`',
        '`pnpm add shadcn/ui button`',
        '`npx shadcn@latest add button`',
      ],
      answer: 3,
      explanation: 'The shadcn CLI has an `add` command that copies the named component in.',
    },
    {
      key: 'tailwind-shadcn:q10',
      kind: 'RAPID_FIRE',
      prompt: 'Which library resolves conflicting Tailwind classes such as `p-2` and `p-4`?',
      options: ['clsx on its own', 'tailwind-merge', 'classnames on its own', 'lodash merge'],
      answer: 1,
      explanation:
        'clsx joins class names, while tailwind-merge understands Tailwind and drops conflicts.',
    },
    {
      key: 'tailwind-shadcn:q11',
      kind: 'RAPID_FIRE',
      prompt: 'How does Tailwind decide which CSS to generate?',
      options: [
        'It ships one huge prebuilt stylesheet',
        'It runs inside the browser at load time',
        'It reads the inline styles of all your pages',
        'It scans your source files for class names',
      ],
      answer: 3,
      explanation:
        'Tailwind scans your files for class names and emits CSS only for those it finds.',
    },
    {
      key: 'tailwind-shadcn:q12',
      kind: 'RAPID_FIRE',
      prompt: 'Which class adds `1rem` of padding on all four sides with the default scale?',
      options: ['`p-1`', '`pad-4`', '`p-4`', '`padding-4`'],
      answer: 2,
      explanation: 'The default spacing unit is 0.25rem, so `p-4` equals 1rem.',
    },
  ],
  reasoning: [
    {
      key: 'tailwind-shadcn:r01',
      prompt:
        'A card looks great in light mode, but in dark mode its text is nearly invisible because someone wrote `bg-white text-gray-900` on it. Explain why this happens, how you would fix it using design tokens, and why that fix scales better than adding `dark:` classes everywhere.',
      rubric: [
        'Identifies that fixed colour utilities do not change with the theme.',
        'Proposes semantic tokens or CSS variables such as background and foreground, defined per theme.',
        'Explains that components then use token classes and the theme switch changes the variable values in one place.',
        'Notes the maintenance gain: no per-component dark overrides to forget or keep in sync.',
      ],
    },
    {
      key: 'tailwind-shadcn:r02',
      prompt:
        'You write `className={`bg-${color}-500`}` where `color` can be `red` or `blue`, and in production the background is missing. Explain what causes this, how you would fix it, and why your fix works.',
      rubric: [
        'Explains that Tailwind scans source text for complete class names and cannot see names built from fragments.',
        'Fixes it by using full literal class names, for example a lookup object mapping each value to its class.',
        'Mentions safelisting as a less preferred fallback, or using a CSS variable for the dynamic part.',
        'Connects the fix to the scanner finding every full class name so the CSS gets generated.',
      ],
    },
  ],
};
