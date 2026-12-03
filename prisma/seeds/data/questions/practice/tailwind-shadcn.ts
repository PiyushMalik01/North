import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'tailwind-shadcn',
  choice: [
    {
      key: 'tailwind-shadcn:p01',
      kind: 'QUIZ',
      prompt:
        'You write `<div className={`text-${color}-500`}>` and set `color` at runtime, but the colour never appears. Why?',
      options: [
        'The `-500` shades are removed from production builds',
        'Template strings are not allowed inside a className attribute in JSX',
        'Classes are fixed after the first render and cannot change later',
        'Tailwind only finds full class names, and never sees `text-red-500`',
      ],
      answer: 3,
      explanation:
        'Tailwind finds classes by reading your source text, so class names must appear in full and not be built from pieces.',
    },
    {
      key: 'tailwind-shadcn:p02',
      kind: 'QUIZ',
      prompt:
        'A card has `class="group"` and its title has `group-hover:underline`. When does the title get underlined?',
      options: [
        'Only when the pointer is directly over the title text itself',
        'When the pointer is over the card, not only over the title',
        'Only after the card has been clicked once',
        'Never, because every group needs a unique name first',
      ],
      answer: 1,
      explanation:
        'The group-hover variant reacts to the hover state of the ancestor marked group.',
    },
    {
      key: 'tailwind-shadcn:p03',
      kind: 'QUIZ',
      prompt: 'Why does the shadcn `Button` use `class-variance-authority` (cva)?',
      options: [
        'To map `variant` and `size` props to class names',
        'To fetch the `Button` code from a server at runtime',
        'To make `hover:` styles work even without Tailwind installed',
        'To merge conflicting classes like `p-2` and `p-4`',
      ],
      answer: 0,
      explanation:
        'cva turns variant props into the matching class strings, while tailwind-merge handles conflicts.',
    },
    {
      key: 'tailwind-shadcn:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which Tailwind class sets `display: flex`?',
      options: ['`flexbox`', '`d-flex`', '`flex`', '`flex-row`'],
      answer: 2,
      explanation: 'The flex utility sets display to flex, and flex-row only sets the direction.',
    },
    {
      key: 'tailwind-shadcn:p05',
      kind: 'RAPID_FIRE',
      prompt: 'What does the `sr-only` class do?',
      options: [
        'Removes the element from the page completely',
        'Shows the element only on small screens, hidden on large',
        'Makes the text read only for everyone but admins',
        'Hides it visually but keeps it for screen readers',
      ],
      answer: 3,
      explanation:
        'sr-only moves the element out of sight while leaving it available to assistive technology.',
    },
    {
      key: 'tailwind-shadcn:p06',
      kind: 'RAPID_FIRE',
      prompt: 'Which class makes the corners fully round, like a pill or circle?',
      options: ['`rounded-full`', '`rounded-circle`', '`border-round`', '`radius-max`'],
      answer: 0,
      explanation:
        'rounded-full sets a very large border radius so the shape becomes a pill or a circle.',
    },
  ],
};
