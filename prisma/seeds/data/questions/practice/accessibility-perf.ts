import type { PracticeQuestionSet } from '../types';

export const practice: PracticeQuestionSet = {
  skill: 'accessibility-perf',
  choice: [
    {
      key: 'accessibility-perf:p01',
      kind: 'QUIZ',
      prompt:
        'A site has a navbar with 40 links, so keyboard users press Tab 40 times on every page. What helps most?',
      options: [
        'Remove the focus outline from all the links on the page',
        'A skip link that jumps to the main content',
        'Add `tabindex="5"` to the main content element',
        'Hide the navbar from sighted users with CSS',
      ],
      answer: 1,
      explanation: 'A skip link lets keyboard users jump straight past repeated navigation.',
    },
    {
      key: 'accessibility-perf:p02',
      kind: 'QUIZ',
      prompt:
        'Your largest image is the hero at the top of the page, and LCP is poor. Which change helps most?',
      options: [
        'Add `loading="lazy"` so that it loads later in the page',
        'Draw it as a CSS background set by JavaScript',
        'Remove its `width` and `height` attributes to save bytes',
        'Drop `loading="lazy"` and add `fetchpriority="high"`',
      ],
      answer: 3,
      explanation:
        'The hero should start loading early, and lazy loading delays exactly the image that LCP measures.',
    },
    {
      key: 'accessibility-perf:p03',
      kind: 'QUIZ',
      prompt:
        'A form shows a field error only as a red border. Which change helps people who cannot see the colour?',
      options: [
        'Make the red border thicker and brighter',
        'Use a darker shade of red for the border',
        'Add an error message in text next to the field',
        'Remove the error text and keep only the border colour',
      ],
      answer: 2,
      explanation:
        'Information should not depend on colour alone, so a text message carries the meaning.',
    },
    {
      key: 'accessibility-perf:p04',
      kind: 'RAPID_FIRE',
      prompt: 'Which attribute links an input to an element that describes it?',
      options: ['`aria-describedby`', '`aria-controls`', '`aria-expanded`', '`aria-haspopup`'],
      answer: 0,
      explanation:
        'aria-describedby points to the id of text that a screen reader reads as the description.',
    },
    {
      key: 'accessibility-perf:p05',
      kind: 'RAPID_FIRE',
      prompt: 'Which attribute delays loading an image until it is near the viewport?',
      options: [
        '`decoding="async"`',
        '`loading="lazy"`',
        '`crossorigin="lazy"`',
        '`srcset="lazy"`',
      ],
      answer: 1,
      explanation: 'The loading attribute set to lazy lets the browser load the image later.',
    },
    {
      key: 'accessibility-perf:p06',
      kind: 'RAPID_FIRE',
      prompt: 'What can a user ask for with `prefers-reduced-motion`?',
      options: [
        'A smaller page size on the network',
        'A darker colour theme for the page',
        'Less animation on the page',
        'Larger text on every page',
      ],
      answer: 2,
      explanation:
        'The media query reports that the user wants less motion, so animations can be toned down.',
    },
  ],
};
